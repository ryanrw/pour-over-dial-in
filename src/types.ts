export const SCORE_KEYS = ['sweetness', 'acidity', 'aroma', 'body', 'bitterness', 'aftertaste'] as const

export type ScoreKey = (typeof SCORE_KEYS)[number]

/** Legacy 0–4 scores, from before the v2 evaluation; kept so old drips still show them. */
export type Scores = Record<ScoreKey, number | null>

export const BREW_STYLES = ['hot', 'iced'] as const

export type BrewStyle = (typeof BREW_STYLES)[number]

/** −2..+2, 0 = just right */
export type Jar = -2 | -1 | 0 | 1 | 2
/** 0 = none, 1 = a little, 2 = clear / long — more is better */
export type Level = 0 | 1 | 2
export type Liking = 'dislike' | 'neutral' | 'like'

/**
 * How a brew tasted, inspired by the SCA Coffee Value Assessment: what the cup
 * was like (balance, notes, flaws) is kept apart from how much you liked it.
 */
export interface Evaluation {
  /** flat ↔ sharp/sour */
  acidity: Jar | null
  /** no structure ↔ harsh bitter */
  bitterness: Jar | null
  /** thin/watery ↔ heavy/muddy */
  body: Jar | null
  /** none / a little / clear */
  sweetness: Level | null
  /** none / short / long (pleasant only) */
  aftertaste: Level | null
  liking: Liking | null
  /** flavor chips, from FLAVOR_NOTES */
  notes: string[]
  /** from FLAWS */
  flaws: string[]
}

/** Balance attributes rated against "just right". */
export const JAR_KEYS = ['acidity', 'bitterness', 'body'] as const satisfies readonly (keyof Evaluation)[]

export type JarKey = (typeof JAR_KEYS)[number]

/** Attributes where more is better. */
export const LEVEL_KEYS = ['sweetness', 'aftertaste'] as const satisfies readonly (keyof Evaluation)[]

export type LevelKey = (typeof LEVEL_KEYS)[number]

export const LIKINGS = ['dislike', 'neutral', 'like'] as const satisfies readonly Liking[]

export const FLAVOR_NOTES = ['fruity', 'citrus', 'berry', 'floral', 'tea', 'caramel', 'chocolate', 'nutty'] as const

export type FlavorNote = (typeof FLAVOR_NOTES)[number]

export const FLAWS = ['dry', 'hollow', 'muddy', 'harsh', 'papery', 'astringent'] as const

export type Flaw = (typeof FLAWS)[number]

/** One coffee being dialed in: the things that stay the same across brews. */
export interface Session {
  id: string
  createdAt: number
  /** last edit, ms; decides which copy wins when syncing */
  updatedAt: number
  /** free-form name, e.g. roaster + lot; may be empty when the bean details say enough */
  coffee: string
  origin: string
  farm: string
  variety: string
  process: string
  /** key into the photo store (IndexedDB), or null */
  photoId: string | null
  dripper: string
  grinder: string
  /** Water TDS in ppm */
  waterTds: number | null
  /** best brew of the bag, one star per style: drip ids */
  best: Partial<Record<BrewStyle, string>>
}

/** What the coffee form edits; the stars are set from the drip form. */
export type SessionInput = Omit<Session, 'id' | 'createdAt' | 'updatedAt' | 'best'>

/** A single brew within a session. */
export interface Drip {
  id: string
  sessionId: string
  createdAt: number
  updatedAt: number
  style: BrewStyle
  /** grams of coffee */
  dose: number | null
  /** the X in 1:X */
  ratio: number | null
  /** grams of water */
  water: number | null
  grind: string
  /** °C */
  temp: number | null
  recipe: string
  /** mm:ss */
  finishTime: string
  evaluation: Evaluation
  /** legacy, read-only: drips from before the evaluation have these instead */
  scores?: Scores
  /** legacy, moved into evaluation.flaws */
  dry?: boolean
  comment: string
  adjustment: string
}

export type DripInput = Omit<Drip, 'id' | 'sessionId' | 'createdAt' | 'updatedAt'>

export interface AppData {
  version: 1
  sessions: Session[]
  drips: Drip[]
  /** only present in exported backups: photoId -> data URL */
  photos?: Record<string, string>
}

export const emptyEvaluation = (): Evaluation => ({
  acidity: null,
  bitterness: null,
  body: null,
  sweetness: null,
  aftertaste: null,
  liking: null,
  notes: [],
  flaws: [],
})

/** Legacy 0–4 into three steps: 0 = not good / not enough, 1–2 = a little, 3–4 = a lot / good. */
const legacyStep = (score: number | null | undefined): Level | null =>
  score == null ? null : score === 0 ? 0 : score <= 2 ? 1 : 2

/**
 * The v2 evaluation for a drip saved before it existed. Balance attributes
 * count high old scores as just right (0 → −2, 1–2 → −1, 3–4 → 0); aroma has
 * no v2 counterpart and stays only in the legacy scores.
 */
function evaluationFromLegacy(scores: Partial<Scores> | undefined, dry: boolean | undefined): Evaluation {
  const evaluation = emptyEvaluation()
  for (const key of JAR_KEYS) {
    const step = legacyStep(scores?.[key])
    evaluation[key] = step == null ? null : ((step - 2) as Jar)
  }
  for (const key of LEVEL_KEYS) evaluation[key] = legacyStep(scores?.[key])
  if (dry) evaluation.flaws = ['dry']
  return evaluation
}

/** Fill in fields added after the first release so older data keeps working. */
export function normalizeData(data: AppData): AppData {
  return {
    version: 1,
    sessions: data.sessions.map((s) => ({
      ...s,
      coffee: s.coffee ?? '',
      origin: s.origin ?? '',
      farm: s.farm ?? '',
      variety: s.variety ?? '',
      process: s.process ?? '',
      photoId: s.photoId ?? null,
      best: s.best ?? {},
      updatedAt: s.updatedAt ?? s.createdAt,
    })),
    drips: data.drips.map((d) => ({
      ...d,
      style: d.style ?? 'hot',
      evaluation: d.evaluation
        ? { ...emptyEvaluation(), ...d.evaluation }
        : evaluationFromLegacy(d.scores, d.dry),
      updatedAt: d.updatedAt ?? d.createdAt,
    })),
  }
}

const beanParts = (s: Session) => [s.origin, s.farm, s.variety, s.process].filter(Boolean)

/**
 * Name to show for a coffee: its optional name, else the first two bean
 * details that were filled in (usually origin + farm).
 */
export function sessionTitle(s: Session): string {
  return s.coffee || beanParts(s).slice(0, 2).join(' ')
}

/** Bean details not already shown in the title, e.g. "Red Bourbon · Natural". */
export function sessionSubtitle(s: Session): string {
  const parts = beanParts(s)
  return (s.coffee ? parts : parts.slice(2)).join(' · ')
}
