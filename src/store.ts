import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import type { User } from './auth'
import { prunePhotos } from './photos'
import { clearKey, entry, localPhotoIds, Outbox, PREFIX, Syncer, type Changes, type SyncState } from './sync'
import {
  BREW_STYLES,
  normalizeData,
  type AppData,
  type Drip,
  type DripInput,
  type Session,
  type SessionInput,
} from './types'
import { uid } from './utils'

/** Data of someone not signed in; also where everything lived before accounts existed. */
export const GUEST_KEY = PREFIX
const userKey = (userId: string) => `${PREFIX}:user:${userId}`

export const emptyData = (): AppData => ({ version: 1, sessions: [], drips: [] })

export function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const v = value as Partial<AppData>
  return v.version === 1 && Array.isArray(v.sessions) && Array.isArray(v.drips)
}

export function loadData(key: string): AppData {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return emptyData()
    const parsed: unknown = JSON.parse(raw)
    return isAppData(parsed) ? normalizeData(parsed) : emptyData()
  } catch {
    return emptyData()
  }
}

/**
 * The working copy for one key. A signed-in user's copy is a cache of the
 * server plus an outbox; a guest's copy is the only copy.
 */
class DataStore {
  readonly key: string
  readonly outbox: Outbox | null
  data: AppData
  private listeners = new Set<() => void>()

  constructor(key: string, outbox: Outbox | null) {
    this.key = key
    this.outbox = outbox
    this.data = loadData(key)
  }

  commit(next: AppData, changes?: Changes) {
    this.data = next
    try {
      localStorage.setItem(this.key, JSON.stringify(next))
    } catch {
      // storage full or blocked; keep working in memory
    }
    if (changes) this.outbox?.add(changes)
    this.listeners.forEach((fn) => fn())
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  getSnapshot = () => this.data
}

interface Account {
  store: DataStore
  syncer: Syncer | null
}

const accounts = new Map<string, Account>()

function account(user: User | null, onExpired: () => void): Account {
  const key = user ? userKey(user.id) : GUEST_KEY
  let acc = accounts.get(key)
  if (!acc) {
    if (!user) {
      acc = { store: new DataStore(key, null), syncer: null }
    } else {
      const outbox = new Outbox(user.id)
      const store = new DataStore(key, outbox)
      acc = { store, syncer: new Syncer(user.id, outbox, (d) => store.commit(d), onExpired) }
    }
    accounts.set(key, acc)
  }
  return acc
}

/** Drop everything this device keeps for a user (on sign-out). */
export function forgetUser(userId: string) {
  const acc = accounts.get(userKey(userId))
  acc?.syncer?.outbox.clear()
  accounts.delete(userKey(userId))
  for (const key of [userKey(userId), `${PREFIX}:outbox:${userId}`, `${PREFIX}:photos:${userId}`]) clearKey(key)
}

/** What a guest saved on this device before signing in. */
export function guestData(): AppData {
  return accounts.get(GUEST_KEY)?.store.data ?? loadData(GUEST_KEY)
}

const BACKUP_PREFIX = `${PREFIX}:backup:`

/**
 * Hand the guest's notes to a signed-in account: merge them into its copy,
 * queue them for upload, and keep the original under a backup key.
 */
export function moveGuestDataTo(user: User, onExpired: () => void): number {
  const guest = guestData()
  const { store } = account(user, onExpired)
  const d = store.data

  const newer = <T extends { id: string; updatedAt: number }>(mine: T[], theirs: T[]) => {
    const byId = new Map(mine.map((r) => [r.id, r]))
    for (const r of theirs) if ((byId.get(r.id)?.updatedAt ?? -1) < r.updatedAt) byId.set(r.id, r)
    return [...byId.values()]
  }
  store.commit(
    { ...d, sessions: newer(d.sessions, guest.sessions), drips: newer(d.drips, guest.drips) },
    // the server keeps whichever copy is newer, so sending everything is safe
    { coffees: guest.sessions.map((s) => entry(s)), drips: guest.drips.map((dr) => entry(dr)) },
  )

  const savedAt = Date.now()
  try {
    localStorage.setItem(`${BACKUP_PREFIX}${savedAt}`, JSON.stringify({ ...guest, savedAt, userId: user.id }))
    localStorage.removeItem(GUEST_KEY)
  } catch {
    // couldn't write the backup: leave the guest copy where it is
  }
  accounts.delete(GUEST_KEY)
  return guest.sessions.length
}

/** Changes on this device that haven't reached the server yet. */
export function unsyncedCount(userId: string): number {
  return accounts.get(userKey(userId))?.syncer?.outbox.size ?? new Outbox(userId).size
}

/** Most recent of the session's creation and its newest drip. */
export function lastActivity(session: Session, drips: Drip[]): number {
  return drips.reduce(
    (latest, d) => (d.sessionId === session.id && d.createdAt > latest ? d.createdAt : latest),
    session.createdAt,
  )
}

export function sortSessions(data: AppData): Session[] {
  return [...data.sessions].sort(
    (a, b) => lastActivity(b, data.drips) - lastActivity(a, data.drips),
  )
}

/**
 * The coffee with its best-of-bag stars brought in line with `drip`: it holds
 * the star of its own style when starred, and no other. Null when nothing changes.
 */
function restar(session: Session | undefined, drip: Drip, starred: boolean): Session | null {
  if (!session) return null
  const best = { ...session.best }
  for (const style of BREW_STYLES) {
    if (best[style] === drip.id && !(starred && style === drip.style)) delete best[style]
  }
  if (starred) best[drip.style] = drip.id
  if (BREW_STYLES.every((style) => best[style] === session.best[style])) return null
  return { ...session, best, updatedAt: Date.now() }
}

const replaceSession = (sessions: Session[], next: Session | null) =>
  next ? sessions.map((s) => (s.id === next.id ? next : s)) : sessions

const noSync = () => () => {}
const SYNC_EVERY_MS = 5 * 60 * 1000
const PUSH_DELAY_MS = 800

export interface SyncStatus {
  state: SyncState
  /** changes waiting to be sent */
  pending: number
}

export function useAppData(user: User | null, onExpired: () => void) {
  const { store, syncer } = account(user, onExpired)
  const data = useSyncExternalStore(store.subscribe, store.getSnapshot)

  const syncState = useSyncExternalStore(syncer?.subscribe ?? noSync, () => syncer?.state ?? 'synced')
  const pending = useSyncExternalStore(syncer?.outbox.subscribe ?? noSync, () => syncer?.outbox.size ?? 0)

  // sync on open, shortly after each change, when back online or back in the app, and now and then
  useEffect(() => {
    if (!syncer) return
    const run = () => void syncer.run()
    let timer: ReturnType<typeof setTimeout> | undefined
    const soon = () => {
      clearTimeout(timer)
      timer = setTimeout(run, PUSH_DELAY_MS)
    }
    const onVisible = () => document.visibilityState === 'visible' && run()
    run()
    const unsubscribe = syncer.outbox.subscribe(() => syncer.outbox.size && soon())
    const interval = setInterval(run, SYNC_EVERY_MS)
    window.addEventListener('online', run)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      clearInterval(interval)
      unsubscribe()
      window.removeEventListener('online', run)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [syncer])

  const photoIds = data.sessions.map((s) => s.photoId).join(',')
  useEffect(() => {
    const keep = localPhotoIds()
    if (!keep) return
    photoIds.split(',').filter(Boolean).forEach((id) => keep.add(id))
    prunePhotos(keep).catch(() => {})
  }, [photoIds])

  const addSession = useCallback(
    (input: SessionInput): Session => {
      const now = Date.now()
      const session: Session = { ...input, id: uid(), createdAt: now, updatedAt: now, best: {} }
      const d = store.data
      store.commit({ ...d, sessions: [...d.sessions, session] }, { coffees: [entry(session)] })
      return session
    },
    [store],
  )

  const updateSession = useCallback(
    (id: string, input: SessionInput) => {
      const d = store.data
      const old = d.sessions.find((s) => s.id === id)
      if (!old) return
      const session: Session = { ...old, ...input, updatedAt: Date.now() }
      store.commit(
        { ...d, sessions: d.sessions.map((s) => (s.id === id ? session : s)) },
        { coffees: [entry(session)] },
      )
    },
    [store],
  )

  const deleteSession = useCallback(
    (id: string) => {
      const d = store.data
      const now = Date.now()
      const session = d.sessions.find((s) => s.id === id)
      if (!session) return
      const gone = d.drips.filter((dr) => dr.sessionId === id)
      store.commit(
        {
          ...d,
          sessions: d.sessions.filter((s) => s.id !== id),
          drips: d.drips.filter((dr) => dr.sessionId !== id),
        },
        {
          coffees: [entry({ ...session, updatedAt: now }, true)],
          drips: gone.map((dr) => entry({ ...dr, updatedAt: now }, true)),
        },
      )
    },
    [store],
  )

  /** `starred` gives the drip the best-of-bag star of its style, or takes it away. */
  const addDrip = useCallback(
    (sessionId: string, input: DripInput, starred: boolean) => {
      const now = Date.now()
      const drip: Drip = { ...input, id: uid(), sessionId, createdAt: now, updatedAt: now }
      const d = store.data
      const session = restar(d.sessions.find((s) => s.id === sessionId), drip, starred)
      store.commit(
        { ...d, sessions: replaceSession(d.sessions, session), drips: [...d.drips, drip] },
        { coffees: session ? [entry(session)] : [], drips: [entry(drip)] },
      )
    },
    [store],
  )

  const updateDrip = useCallback(
    (id: string, input: DripInput, starred: boolean) => {
      const d = store.data
      const old = d.drips.find((dr) => dr.id === id)
      if (!old) return
      const drip: Drip = { ...old, ...input, updatedAt: Date.now() }
      const session = restar(d.sessions.find((s) => s.id === drip.sessionId), drip, starred)
      store.commit(
        {
          ...d,
          sessions: replaceSession(d.sessions, session),
          drips: d.drips.map((dr) => (dr.id === id ? drip : dr)),
        },
        { coffees: session ? [entry(session)] : [], drips: [entry(drip)] },
      )
    },
    [store],
  )

  const deleteDrip = useCallback(
    (id: string) => {
      const d = store.data
      const drip = d.drips.find((dr) => dr.id === id)
      if (!drip) return
      const session = restar(d.sessions.find((s) => s.id === drip.sessionId), drip, false)
      store.commit(
        {
          ...d,
          sessions: replaceSession(d.sessions, session),
          drips: d.drips.filter((dr) => dr.id !== id),
        },
        {
          coffees: session ? [entry(session)] : [],
          drips: [entry({ ...drip, updatedAt: Date.now() }, true)],
        },
      )
    },
    [store],
  )

  /** Import a backup file: it replaces everything, on the server too when signed in. */
  const replaceAll = useCallback(
    (raw: AppData) => {
      const now = Date.now()
      const next = normalizeData(raw)
      const d = store.data
      const keepS = new Set(next.sessions.map((s) => s.id))
      const keepD = new Set(next.drips.map((dr) => dr.id))
      // stamp everything with now so the import wins over older server copies
      next.sessions = next.sessions.map((s) => ({ ...s, updatedAt: now }))
      next.drips = next.drips.map((dr) => ({ ...dr, updatedAt: now }))
      store.commit(next, {
        coffees: [
          ...d.sessions.filter((s) => !keepS.has(s.id)).map((s) => entry({ ...s, updatedAt: now }, true)),
          ...next.sessions.map((s) => entry(s)),
        ],
        drips: [
          ...d.drips.filter((dr) => !keepD.has(dr.id)).map((dr) => entry({ ...dr, updatedAt: now }, true)),
          ...next.drips.map((dr) => entry(dr)),
        ],
      })
    },
    [store],
  )

  const syncStatus = useMemo<SyncStatus | null>(
    () => (syncer ? { state: syncState, pending } : null),
    [syncer, syncState, pending],
  )

  return {
    data,
    syncStatus,
    addSession,
    updateSession,
    deleteSession,
    addDrip,
    updateDrip,
    deleteDrip,
    replaceAll,
  }
}
