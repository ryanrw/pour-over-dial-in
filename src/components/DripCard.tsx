import { useI18n, type Dict } from '../i18n'
import { JAR_KEYS, LESS_KEYS, MORE_KEYS, type Drip, type FlavorNote, type Flaw } from '../types'
import { signed } from '../utils'
import { CopyIcon, EditIcon, TrashIcon } from './Icons'

interface Props {
  drip: Drip
  index: number
  /** the brew of the same style right before this one, to highlight what was changed */
  previous?: Drip
  isLatest: boolean
  /** best of the bag for its style */
  starred: boolean
  onEdit: () => void
  onUseAsBase: () => void
  onDelete: () => void
}

interface Param {
  key: keyof Drip
  label: string
  value: string
}

function params(d: Drip, label: Dict['chip']): Param[] {
  const list: Param[] = [
    { key: 'dose', label: label.dose, value: d.dose != null ? `${d.dose}g` : '' },
    { key: 'ratio', label: label.ratio, value: d.ratio != null ? `1:${d.ratio}` : '' },
    { key: 'water', label: label.water, value: d.water != null ? `${d.water}g` : '' },
    { key: 'grind', label: label.grind, value: d.grind },
    { key: 'temp', label: label.temp, value: d.temp != null ? `${d.temp}°C` : '' },
    { key: 'finishTime', label: label.time, value: d.finishTime },
  ]
  return list.filter((p) => p.value)
}

export function DripCard({ drip, index, previous, isLatest, starred, onEdit, onUseAsBase, onDelete }: Props) {
  const { t, formatDateTime } = useI18n()
  const ev = drip.evaluation
  const jars = JAR_KEYS.filter((k) => ev[k] != null)
  const levels = [...LESS_KEYS, ...MORE_KEYS].filter((k) => ev[k] != null)
  const recipeChanged = previous != null && previous.recipe !== drip.recipe

  return (
    <article className={`drip-card ${starred ? `starred ${drip.style}` : ''}`}>
      <header className="drip-header">
        <div>
          <span className="drip-index">#{index}</span>
          <span className={`style-tag ${drip.style}`}>{t.style[drip.style]}</span>
          <time className="drip-time">{formatDateTime(drip.createdAt)}</time>
        </div>
        <div className="drip-actions">
          {(ev.liking || starred) && (
            <span className={`liking-badge ${ev.liking ?? ''}`} title={starred ? t.best : undefined}>
              {[ev.liking && t.liking[ev.liking], starred && '★'].filter(Boolean).join(' ')}
            </span>
          )}
          {!isLatest && (
            <button
              type="button"
              className="icon-btn sm"
              onClick={onUseAsBase}
              title={t.useAsBase}
              aria-label={t.useAsBase}
            >
              <CopyIcon />
            </button>
          )}
          <button type="button" className="icon-btn sm" onClick={onEdit} aria-label={t.edit}>
            <EditIcon />
          </button>
          <button type="button" className="icon-btn sm danger" onClick={onDelete} aria-label={t.delete}>
            <TrashIcon />
          </button>
        </div>
      </header>

      <div className="chips">
        {params(drip, t.chip).map((p) => (
          <span
            key={p.key}
            className={`chip ${previous && previous[p.key] !== drip[p.key] ? 'changed' : ''}`}
          >
            <small>{p.label}</small>
            {p.value}
          </span>
        ))}
      </div>

      {drip.recipe && (
        <p className={`drip-recipe ${recipeChanged ? 'changed' : ''}`}>{drip.recipe}</p>
      )}

      {(jars.length > 0 || levels.length > 0) && (
        <div className="balance">
          {jars.map((k) => {
            const v = ev[k] ?? 0
            return (
              <div key={k} className="balance-row">
                <span className="balance-label">{t.scoresShort[k]}</span>
                <Track count={5} isOn={(i) => i - 2 === v} mid={2} />
                <span className={`balance-value ${v ? 'off' : ''}`}>
                  {v ? `${signed(v)} ${t.jarOff[k][v < 0 ? 0 : 1]}` : t.justRight}
                </span>
              </div>
            )
          })}
          {levels.map((k) => {
            const v = ev[k] ?? 0
            // where less is better, any amount is off
            const off = k === 'bitterness' && v > 0
            return (
              <div key={k} className="balance-row">
                <span className="balance-label">{t.scoresShort[k]}</span>
                {/* none / a little / a lot: empty, half, full */}
                <Track count={2} isOn={(i) => i < v} />
                <span className={`balance-value ${off ? 'off' : ''}`}>{t.levels[k][v]}</span>
              </div>
            )
          })}
        </div>
      )}

      {(ev.notes.length > 0 || ev.flaws.length > 0) && (
        <div className="tags">
          {ev.notes.map((n) => (
            <span key={n} className="tag">
              {t.flavorNotes[n as FlavorNote] ?? n}
            </span>
          ))}
          {ev.flaws.map((f) => (
            <span key={f} className="tag flaw">
              {t.flaws[f as Flaw] ?? f}
            </span>
          ))}
        </div>
      )}

      {drip.comment && (
        <div className="note">
          <span className="note-label">{t.comment}</span>
          <p>{drip.comment}</p>
        </div>
      )}
      {drip.adjustment && (
        <div className="note adjust">
          <span className="note-label">{t.adjustment}</span>
          <p>{drip.adjustment}</p>
        </div>
      )}
    </article>
  )
}

/** A small segmented bar showing where a rating sits. */
function Track({ count, isOn, mid }: { count: number; isOn: (i: number) => boolean; mid?: number }) {
  return (
    <span className="track" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={isOn(i) ? 'on' : i === mid ? 'mid' : ''} />
      ))}
    </span>
  )
}
