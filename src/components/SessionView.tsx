import { useI18n } from '../i18n'
import { useState } from 'react'
import { usePhotoUrl } from '../photos'
import { BREW_STYLES, bestOf, sessionSubtitle, sessionTitle, type BrewStyle, type Drip, type Session } from '../types'
import { DripCard } from './DripCard'
import { Segmented } from './Fields'
import { EditIcon, PlusIcon, TrashIcon } from './Icons'
import { Modal } from './Modal'

interface Props {
  session: Session
  /** oldest first */
  drips: Drip[]
  onEditSession: () => void
  onDeleteSession: () => void
  onNewDrip: (base?: Drip) => void
  onEditDrip: (drip: Drip) => void
  onDeleteDrip: (drip: Drip) => void
}

export function SessionView({
  session,
  drips,
  onEditSession,
  onDeleteSession,
  onNewDrip,
  onEditDrip,
  onDeleteDrip,
}: Props) {
  const { t } = useI18n()
  const photoUrl = usePhotoUrl(session.photoId)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [filter, setFilter] = useState<BrewStyle | 'all'>('all')
  const best = { hot: bestOf(drips, 'hot'), iced: bestOf(drips, 'iced') } satisfies Record<BrewStyle, Drip | undefined>
  const beans = sessionSubtitle(session)
  const details = [
    { label: t.dripper, value: session.dripper },
    { label: t.grinder, value: session.grinder },
    { label: t.waterTds, value: session.waterTds != null ? `${session.waterTds} ppm` : '' },
  ]

  return (
    <div className="session-view">
      <header className="session-header">
        <div className="session-title-row">
          {photoUrl && (
            <button type="button" className="session-photo" onClick={() => setPhotoOpen(true)}>
              <img src={photoUrl} alt="" />
            </button>
          )}
          <div className="session-title">
            <h1>{sessionTitle(session)}</h1>
            {beans && <p className="session-beans">{beans}</p>}
          </div>
          <div className="session-actions">
            <button type="button" className="icon-btn" onClick={onEditSession} aria-label={t.editCoffee}>
              <EditIcon />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              onClick={onDeleteSession}
              aria-label={t.deleteCoffee}
            >
              <TrashIcon />
            </button>
          </div>
        </div>
        <dl className="session-details">
          {details.map((d) => (
            <div key={d.label}>
              <dt>{d.label}</dt>
              <dd>{d.value || '—'}</dd>
            </div>
          ))}
        </dl>
      </header>

      <button type="button" className="new-note" onClick={() => onNewDrip()}>
        <span className="new-note-icon">
          <PlusIcon width={22} height={22} />
        </span>
        {t.newNote}
      </button>

      {drips.length > 0 && (
        <div className="style-filter">
          <Segmented
            label={t.styleLabel}
            options={[
              { value: 'all' as const, label: t.allStyles },
              ...BREW_STYLES.map((s) => ({ value: s, label: t.style[s] })),
            ]}
            value={filter}
            onChange={setFilter}
          />
          <div className="best-boxes">
            {(filter === 'all' ? BREW_STYLES : [filter]).map((style) => {
              const d = best[style]
              const facts = d
                ? [
                    `#${drips.indexOf(d) + 1}`,
                    d.ratio != null && `1:${d.ratio}`,
                    d.grind && `${t.chip.grind} ${d.grind}`,
                    d.temp != null && `${d.temp}°C`,
                  ]
                : [t.bestNone]
              return (
                <div key={style} className={`best-box ${style} ${d ? '' : 'empty'}`}>
                  <span className="best-box-title">{`★ ${t.best} · ${t.style[style]}`}</span>
                  <span>{facts.filter(Boolean).join(' · ')}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="drip-list">
        {drips
          .map((drip, i) => ({ drip, i }))
          .filter(({ drip }) => filter === 'all' || drip.style === filter)
          .map(({ drip, i }) => (
            <DripCard
              key={drip.id}
              drip={drip}
              index={i + 1}
              // compare with the last brew of the same style: hot and iced recipes differ on purpose
              previous={drips.findLast((d, j) => j < i && d.style === drip.style)}
              isLatest={i === drips.length - 1}
              starred={best[drip.style]?.id === drip.id}
              onEdit={() => onEditDrip(drip)}
              onUseAsBase={() => onNewDrip(drip)}
              onDelete={() => onDeleteDrip(drip)}
            />
          ))
          .reverse()}
      </div>

      {drips.length === 0 && <p className="empty-hint">{t.noNotes}</p>}

      {photoOpen && photoUrl && (
        <Modal title={sessionTitle(session)} onClose={() => setPhotoOpen(false)}>
          <img className="photo-full" src={photoUrl} alt="" />
        </Modal>
      )}
    </div>
  )
}
