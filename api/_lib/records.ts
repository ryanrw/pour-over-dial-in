/** One coffee or drip as it travels between the app and the API. */
export interface Entry {
  id: string
  /** client clock, ms; the newer write wins */
  updatedAt: number
  deleted: boolean
  data: Record<string, unknown>
}

export interface Push {
  coffees: Entry[]
  drips: Entry[]
}

const MAX_ENTRIES = 5000
export const ID_RE = /^[A-Za-z0-9_-]{1,64}$/

function isEntry(v: unknown): v is Entry {
  if (!v || typeof v !== 'object') return false
  const e = v as Partial<Entry>
  return (
    typeof e.id === 'string' &&
    ID_RE.test(e.id) &&
    Number.isSafeInteger(e.updatedAt) &&
    typeof e.deleted === 'boolean' &&
    !!e.data &&
    typeof e.data === 'object' &&
    !Array.isArray(e.data)
  )
}

const isEntries = (v: unknown): v is Entry[] =>
  Array.isArray(v) && v.length <= MAX_ENTRIES && v.every(isEntry)

export function parsePush(body: unknown): Push | null {
  if (!body || typeof body !== 'object') return null
  const { coffees = [], drips = [] } = body as Partial<Push>
  if (!isEntries(coffees) || !isEntries(drips)) return null
  if (!drips.every((d) => typeof d.data.sessionId === 'string')) return null
  return { coffees, drips }
}
