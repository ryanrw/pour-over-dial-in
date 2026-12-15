import { useMemo, useState } from 'react'
import { useAuth } from './auth'
import { AccountBox } from './components/AccountBox'
import { CloudUploadPrompt } from './components/CloudUploadPrompt'
import { DripForm, type DripStarts } from './components/DripForm'
import { DripperIcon, MenuIcon } from './components/Icons'
import { InstallPrompt } from './components/InstallPrompt'
import { LangSwitch } from './components/LangSwitch'
import { Modal } from './components/Modal'
import { SessionForm } from './components/SessionForm'
import { SessionView } from './components/SessionView'
import { Sidebar } from './components/Sidebar'
import { useI18n } from './i18n'
import { useInstall } from './install'
import { parseBackup, restoreBackup } from './backup'
import { putPhoto } from './photos'
import { forgetUser, guestData, moveGuestDataTo, sortSessions, unsyncedCount, useAppData } from './store'
import {
  BREW_STYLES,
  bestOf,
  emptyEvaluation,
  sessionTitle,
  type AppData,
  type BrewStyle,
  type Drip,
  type DripInput,
  type Session,
  type SessionInput,
} from './types'
import { uid } from './utils'

type SessionEditor = { mode: 'new' } | { mode: 'edit'; session: Session }
type DripEditor = { mode: 'new'; initial: DripInput; starts?: DripStarts } | { mode: 'edit'; drip: Drip }

const DEFAULT_DRIP: DripInput = {
  style: 'hot',
  dose: 15,
  ratio: 16,
  water: 240,
  grind: '',
  temp: 93,
  recipe: '',
  finishTime: '',
  evaluation: emptyEvaluation(),
  comment: '',
  adjustment: '',
}

/** Carry over brew parameters; the evaluation is always filled in fresh. */
function draftFrom(base: Drip | undefined, keepGrind: boolean): DripInput {
  if (!base) return { ...DEFAULT_DRIP, evaluation: emptyEvaluation() }
  return {
    ...DEFAULT_DRIP,
    style: base.style,
    dose: base.dose,
    ratio: base.ratio,
    water: base.water,
    grind: keepGrind ? base.grind : '',
    temp: base.temp,
    recipe: base.recipe,
    finishTime: base.finishTime,
    evaluation: emptyEvaluation(),
  }
}

export default function App() {
  const { t } = useI18n()
  const auth = useAuth()
  const store = useAppData(auth.user, auth.expired)
  const { data } = store

  const sessions = useMemo(() => sortSessions(data), [data])
  // on launch, open the most recently used coffee
  const [selectedId, setSelectedId] = useState<string | null>(() => sessions[0]?.id ?? null)
  const current = sessions.find((s) => s.id === selectedId) ?? sessions[0] ?? null

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sessionEditor, setSessionEditor] = useState<SessionEditor | null>(null)
  const [dripEditor, setDripEditor] = useState<DripEditor | null>(null)
  const install = useInstall()

  const signOut = async () => {
    const user = auth.user
    if (!user) return
    const unsynced = unsyncedCount(user.id)
    if (unsynced && !confirm(t.account.confirmSignOut(unsynced))) return
    await auth.signOut()
    // don't leave this account's notes on a device someone else may use next
    forgetUser(user.id)
    setSelectedId(null)
  }
  const account = { ...auth, signOut }

  // notes saved before signing in: offer to move them into the account
  const [uploadHidden, setUploadHidden] = useState(false)
  const userId = auth.user?.id
  const guest = useMemo(() => (userId ? guestData() : null), [userId])
  const uploadOpen = !!auth.user && !!guest?.sessions.length && !uploadHidden && !sessionEditor && !dripEditor
  const uploadPrompt = uploadOpen && guest && auth.user && (
    <CloudUploadPrompt
      email={auth.user.email}
      coffees={guest.sessions.length}
      brews={guest.drips.length}
      onLater={() => setUploadHidden(true)}
      onUpload={() => {
        if (!auth.user) return
        moveGuestDataTo(auth.user, auth.expired)
        setUploadHidden(true) // nothing left to upload; the prompt won't come back
      }}
    />
  )

  // never stack the install popup on top of a form or the upload prompt
  const installPrompt = install.open && !sessionEditor && !dripEditor && !uploadOpen && (
    <InstallPrompt
      platform={install.platform}
      canPrompt={install.canPrompt}
      onInstall={install.install}
      onClose={install.dismiss}
    />
  )

  const dripCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const d of data.drips) counts.set(d.sessionId, (counts.get(d.sessionId) ?? 0) + 1)
    return counts
  }, [data.drips])

  const currentDrips = useMemo(
    () =>
      current
        ? data.drips.filter((d) => d.sessionId === current.id).sort((a, b) => a.createdAt - b.createdAt)
        : [],
    [data.drips, current],
  )

  const selectSession = (id: string) => {
    setSelectedId(id)
    setSidebarOpen(false)
    window.scrollTo({ top: 0 })
  }

  const openNewSession = () => {
    setSidebarOpen(false)
    setSessionEditor({ mode: 'new' })
  }

  const saveSession = async (input: SessionInput, photo: Blob | null | undefined, existing?: Session) => {
    if (photo) {
      const photoId = uid()
      try {
        await putPhoto(photoId, photo)
        input = { ...input, photoId }
      } catch {
        alert(t.photoFailed)
        return
      }
    } else if (photo === null) {
      input = { ...input, photoId: null }
    }
    // the replaced photo is cleaned up by the store once nothing points to it
    if (existing) store.updateSession(existing.id, input)
    else setSelectedId(store.addSession(input).id)
    setSessionEditor(null)
  }

  const openNewDrip = (base?: Drip) => {
    if (!current) return
    const from = base ?? currentDrips.at(-1)
    if (from) {
      // each style starts from its own last brew: hot and iced recipes differ on purpose
      const starts: DripStarts = {}
      for (const style of BREW_STYLES) {
        const src = style === from.style ? from : currentDrips.findLast((d) => d.style === style)
        if (src) starts[style] = { draft: draftFrom(src, true), adjustment: src.adjustment }
      }
      setDripEditor({ mode: 'new', initial: draftFrom(from, true), starts })
      return
    }
    // first brew of this coffee: start from the most recent brew of any coffee
    const lastAnywhere = [...data.drips].sort((a, b) => b.createdAt - a.createdAt)[0]
    const lastSession = lastAnywhere && data.sessions.find((s) => s.id === lastAnywhere.sessionId)
    setDripEditor({
      mode: 'new',
      initial: draftFrom(lastAnywhere, lastSession?.grinder === current.grinder),
    })
  }

  const saveDrip = (input: DripInput, starred: boolean) => {
    if (!dripEditor || !current) return
    if (dripEditor.mode === 'new') store.addDrip(current.id, input, starred)
    else store.updateDrip(dripEditor.drip.id, input, starred)
    setDripEditor(null)
  }

  /** # of the drip holding each style's star, other than the one being edited */
  const otherStars = (editingId?: string) => {
    const stars: Partial<Record<BrewStyle, number>> = {}
    for (const style of BREW_STYLES) {
      const best = bestOf(currentDrips, style)
      if (best && best.id !== editingId) stars[style] = currentDrips.indexOf(best) + 1
    }
    return stars
  }

  const deleteSession = () => {
    if (!current) return
    if (confirm(t.confirmDeleteCoffee(sessionTitle(current), currentDrips.length))) {
      store.deleteSession(current.id)
      setSelectedId(null)
    }
  }

  const deleteDrip = (drip: Drip) => {
    if (confirm(t.confirmDeleteNote)) store.deleteDrip(drip.id)
  }

  // new sessions start with the gear from the last coffee; only the beans change
  const newSessionInitial = sessions[0]
    ? { dripper: sessions[0].dripper, grinder: sessions[0].grinder, waterTds: sessions[0].waterTds }
    : {}

  if (!current) {
    return (
      <main className="welcome">
        <div className="welcome-lang">
          <LangSwitch />
        </div>
        <div className="welcome-mark">
          <DripperIcon width={40} height={40} strokeWidth={1.5} />
        </div>
        <h1>{t.appName}</h1>
        <p className="welcome-lede">
          {t.tagline}
          <br />
          {t.welcomeStart}
        </p>
        <div className="card">
          <SessionForm id="welcome-session" initial={{}} sessions={[]} onSubmit={(i, p) => saveSession(i, p)} />
          <button type="submit" form="welcome-session" className="btn primary block">
            {t.startDialIn}
          </button>
        </div>
        <ImportLink onImport={store.replaceAll} />
        <AccountBox auth={account} />
        {uploadPrompt}
        {installPrompt}
      </main>
    )
  }

  return (
    <div className="layout">
      <button
        type="button"
        className="fab-menu"
        onClick={() => setSidebarOpen(true)}
        aria-label={t.coffees}
      >
        <MenuIcon />
      </button>

      <Sidebar
        open={sidebarOpen}
        sessions={sessions}
        dripCounts={dripCounts}
        currentId={current.id}
        data={data}
        auth={account}
        syncStatus={store.syncStatus}
        onSelect={selectSession}
        onNew={openNewSession}
        onClose={() => setSidebarOpen(false)}
        onInstallApp={
          install.available
            ? () => {
                setSidebarOpen(false)
                install.show()
              }
            : undefined
        }
        onImport={(next) => {
          store.replaceAll(next)
          setSelectedId(null)
          setSidebarOpen(false)
        }}
      />

      <main className="main">
        <SessionView
          // a fresh view per coffee, so the hot/iced filter doesn't carry over
          key={current.id}
          session={current}
          drips={currentDrips}
          onEditSession={() => setSessionEditor({ mode: 'edit', session: current })}
          onDeleteSession={deleteSession}
          onNewDrip={openNewDrip}
          onEditDrip={(drip) => setDripEditor({ mode: 'edit', drip })}
          onDeleteDrip={deleteDrip}
        />
      </main>

      {sessionEditor && (
        <Modal
          title={sessionEditor.mode === 'new' ? t.newCoffee : t.editCoffee}
          onClose={() => setSessionEditor(null)}
          footer={
            <button type="submit" form="session-form" className="btn primary block">
              {sessionEditor.mode === 'new' ? t.startDialIn : t.save}
            </button>
          }
        >
          <SessionForm
            id="session-form"
            initial={sessionEditor.mode === 'new' ? newSessionInitial : sessionEditor.session}
            sessions={data.sessions}
            onSubmit={(input, photo) =>
              saveSession(input, photo, sessionEditor.mode === 'edit' ? sessionEditor.session : undefined)
            }
          />
        </Modal>
      )}

      {dripEditor && (
        <Modal
          title={dripEditor.mode === 'new' ? t.newNote : t.editNote}
          onClose={() => setDripEditor(null)}
          footer={
            <button type="submit" form="drip-form" className="btn primary block">
              {t.save}
            </button>
          }
        >
          <DripForm
            id="drip-form"
            initial={dripEditor.mode === 'new' ? dripEditor.initial : dripEditor.drip}
            starts={dripEditor.mode === 'new' ? dripEditor.starts : undefined}
            otherStars={otherStars(dripEditor.mode === 'edit' ? dripEditor.drip.id : undefined)}
            starred={
              dripEditor.mode === 'edit' && bestOf(currentDrips, dripEditor.drip.style)?.id === dripEditor.drip.id
            }
            onSubmit={saveDrip}
          />
        </Modal>
      )}

      {uploadPrompt}
      {installPrompt}
    </div>
  )
}

function ImportLink({ onImport }: { onImport: (data: AppData) => void }) {
  const { t } = useI18n()
  const pick = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      const backup = parseBackup(await file.text())
      if (!backup) {
        alert(t.invalidFile)
        return
      }
      onImport(await restoreBackup(backup))
    }
    input.click()
  }
  return (
    <button type="button" className="link-btn welcome-import" onClick={pick}>
      {t.haveBackup}
    </button>
  )
}
