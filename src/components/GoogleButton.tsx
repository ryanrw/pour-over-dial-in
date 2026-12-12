import { useEffect, useRef, useState } from 'react'
import { GOOGLE_CLIENT_ID, loadGoogleId } from '../auth'
import { useI18n } from '../i18n'

interface Props {
  onCredential: (credential: string) => void
}

/** Google's own "Sign in with Google" button; renders nothing if it can't load (e.g. offline). */
export function GoogleButton({ onCredential }: Props) {
  const { lang, t } = useI18n()
  const ref = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    callback.current = onCredential
  })

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    let cancelled = false
    loadGoogleId()
      .then((gid) => {
        if (cancelled || !ref.current) return
        gid.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r) => callback.current(r.credential) })
        gid.renderButton(ref.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          width: Math.min(ref.current.clientWidth || 280, 400),
          locale: lang,
        })
        setFailed(false)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [lang])

  if (!GOOGLE_CLIENT_ID) return null
  return (
    <>
      <div ref={ref} className="google-btn" />
      {failed && <p className="hint">{t.account.unavailable}</p>}
    </>
  )
}
