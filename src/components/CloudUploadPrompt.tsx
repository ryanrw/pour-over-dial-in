import { useI18n } from '../i18n'
import { Modal } from './Modal'

interface Props {
  email: string
  coffees: number
  brews: number
  onUpload: () => void
  onLater: () => void
}

/** Shown after sign-in when this device still has notes saved as a guest. */
export function CloudUploadPrompt({ email, coffees, brews, onUpload, onLater }: Props) {
  const { t } = useI18n()
  const c = t.cloudUpload

  return (
    <Modal
      title={c.title}
      onClose={onLater}
      footer={
        <div className="install-actions">
          <button type="button" className="btn ghost" onClick={onLater}>
            {c.later}
          </button>
          <button type="button" className="btn primary" onClick={onUpload}>
            {c.upload}
          </button>
        </div>
      }
    >
      <div className="cloud-upload">
        <p>{c.found(coffees, brews)}</p>
        <p>{c.where(email)}</p>
        <p className="hint">{c.backup}</p>
      </div>
    </Modal>
  )
}
