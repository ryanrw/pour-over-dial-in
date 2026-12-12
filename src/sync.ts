import { getPhoto } from './photos'
import { normalizeData, type AppData, type Drip, type Session } from './types'

/** One coffee or drip on its way to (or from) the server. Mirrors api/_lib/records.ts. */
export interface Entry {
  id: string
  updatedAt: number
  deleted: boolean
  data: Session | Drip
}

export interface Changes {
  coffees?: Entry[]
  drips?: Entry[]
}

export const entry = (record: Session | Drip, deleted = false): Entry => ({
  id: record.id,
  updatedAt: record.updatedAt,
  deleted,
  data: record,
})

export const PREFIX = 'pour-over-dial-in:v1'

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or blocked; the in-memory copy still syncs
  }
}

type Pending = { coffees: Record<string, Entry>; drips: Record<string, Entry> }

/**
 * Changes not yet accepted by the server, kept in localStorage so they survive
 * going offline and closing the app. Only the latest change per record is kept.
 */
export class Outbox {
  private readonly key: string
  private pending: Pending
  private listeners = new Set<() => void>()

  constructor(userId: string) {
    this.key = `${PREFIX}:outbox:${userId}`
    this.pending = readJson<Pending>(this.key) ?? { coffees: {}, drips: {} }
  }

  add({ coffees = [], drips = [] }: Changes) {
    if (!coffees.length && !drips.length) return
    for (const e of coffees) this.pending.coffees[e.id] = e
    for (const e of drips) this.pending.drips[e.id] = e
    this.save()
  }

  /** Forget what the server took, unless the record changed again since. */
  ack(sent: Pending) {
    for (const kind of ['coffees', 'drips'] as const) {
      for (const e of Object.values(sent[kind])) {
        if (this.pending[kind][e.id]?.updatedAt === e.updatedAt) delete this.pending[kind][e.id]
      }
    }
    this.save()
  }

  snapshot(): Pending {
    return { coffees: { ...this.pending.coffees }, drips: { ...this.pending.drips } }
  }

  get size() {
    return Object.keys(this.pending.coffees).length + Object.keys(this.pending.drips).length
  }

  clear() {
    this.pending = { coffees: {}, drips: {} }
    try {
      localStorage.removeItem(this.key)
    } catch {
      // ignore
    }
    this.emit()
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private save() {
    writeJson(this.key, this.pending)
    this.emit()
  }

  private emit() {
    this.listeners.forEach((fn) => fn())
  }
}

/** Server copy plus the changes this device hasn't sent yet. */
export function overlay(server: { coffees: Entry[]; drips: Entry[] }, pending: Pending): AppData {
  const sessions = new Map<string, Session>()
  const drips = new Map<string, Drip>()
  for (const e of server.coffees) sessions.set(e.id, { ...(e.data as Session), id: e.id, updatedAt: e.updatedAt })
  for (const e of server.drips) drips.set(e.id, { ...(e.data as Drip), id: e.id, updatedAt: e.updatedAt })
  for (const e of Object.values(pending.coffees)) {
    if (e.deleted) sessions.delete(e.id)
    else sessions.set(e.id, e.data as Session)
  }
  for (const e of Object.values(pending.drips)) {
    if (e.deleted) drips.delete(e.id)
    else drips.set(e.id, e.data as Drip)
  }
  return normalizeData({
    version: 1,
    sessions: [...sessions.values()],
    drips: [...drips.values()].filter((d) => sessions.has(d.sessionId)),
  })
}

export type SyncState = 'synced' | 'syncing' | 'offline' | 'error'

export class AuthExpired extends Error {}

/**
 * Pushes the outbox, then pulls the full data set. Runs one pass at a time;
 * a request while running schedules one more pass.
 */
export class Syncer {
  state: SyncState = 'syncing'
  private running = false
  private again = false
  private knownPhotosKey: string
  private knownPhotos: Set<string>
  private listeners = new Set<() => void>()
  readonly outbox: Outbox
  private readonly apply: (data: AppData) => void
  private readonly onExpired: () => void

  constructor(userId: string, outbox: Outbox, apply: (data: AppData) => void, onExpired: () => void) {
    this.outbox = outbox
    this.apply = apply
    this.onExpired = onExpired
    this.knownPhotosKey = `${PREFIX}:photos:${userId}`
    this.knownPhotos = new Set(readJson<string[]>(this.knownPhotosKey) ?? [])
  }

  async run() {
    if (this.running) {
      this.again = true
      return
    }
    this.running = true
    this.setState('syncing')
    try {
      do {
        this.again = false
        await this.pass()
      } while (this.again)
      this.setState('synced')
    } catch (e) {
      if (e instanceof AuthExpired) this.onExpired()
      this.setState(navigator.onLine === false || e instanceof TypeError ? 'offline' : 'error')
    } finally {
      this.running = false
    }
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private setState(state: SyncState) {
    this.state = state
    this.listeners.forEach((fn) => fn())
  }

  private async pass() {
    const sent = this.outbox.snapshot()
    const coffees = Object.values(sent.coffees)
    const drips = Object.values(sent.drips)
    let photoFailed = false
    if (coffees.length || drips.length) {
      const waiting = await this.uploadPhotos(coffees)
      photoFailed = waiting.size > 0
      await call('/api/sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ coffees, drips }),
      })
      // a coffee whose photo didn't make it stays queued, so the photo is retried next time
      for (const id of waiting) delete sent.coffees[id]
      this.outbox.ack(sent)
    }

    const res = await call('/api/sync')
    const server = (await res.json()) as { coffees: Entry[]; drips: Entry[]; photos: string[] }
    this.knownPhotos = new Set(server.photos)
    writeJson(this.knownPhotosKey, server.photos)
    // read the outbox again: edits made while we were waiting must survive
    this.apply(overlay(server, this.outbox.snapshot()))
    if (photoFailed) throw new Error('photo upload failed')
  }

  /**
   * Photos go up before the coffees that point at them. A failed photo doesn't
   * hold back the notes: returns the ids of coffees whose photo is still waiting.
   */
  private async uploadPhotos(coffees: Entry[]): Promise<Set<string>> {
    const waiting = new Set<string>()
    for (const e of coffees) {
      const photoId = !e.deleted && (e.data as Session).photoId
      if (!photoId || this.knownPhotos.has(photoId)) continue
      const blob = await getPhoto(photoId).catch(() => undefined)
      if (!blob) continue // never on this device, so it came from the server
      try {
        await call(`/api/photos/${encodeURIComponent(photoId)}`, {
          method: 'PUT',
          headers: { 'content-type': blob.type || 'image/jpeg' },
          body: blob,
        })
      } catch (err) {
        if (err instanceof AuthExpired || err instanceof TypeError) throw err // signed out / offline
        waiting.add(e.id)
        continue
      }
      this.knownPhotos.add(photoId)
      writeJson(this.knownPhotosKey, [...this.knownPhotos])
    }
    return waiting
  }
}

async function call(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init)
  if (res.status === 401) throw new AuthExpired()
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  return res
}

/**
 * Every photo id still referenced by data kept on this device (any account,
 * backups, outboxes); null when storage can't be read, so nothing gets pruned.
 */
export function localPhotoIds(): Set<string> | null {
  const ids = new Set<string>()
  const add = (s: unknown) => {
    const id = (s as Partial<Session> | null)?.photoId
    if (typeof id === 'string') ids.add(id)
  }
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(PREFIX)) continue
      const value = readJson<Partial<AppData> & Partial<Pending>>(key)
      if (Array.isArray(value?.sessions)) value.sessions.forEach(add)
      else if (value?.coffees) Object.values(value.coffees).forEach((e) => add(e.data))
    }
  } catch {
    return null
  }
  return ids
}

export const clearKey = (key: string) => {
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}
