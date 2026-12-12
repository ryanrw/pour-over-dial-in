import type { Auth } from '../auth'
import { useI18n } from '../i18n'
import { GoogleButton } from './GoogleButton'

interface Props {
  auth: Auth
  /** one-line sync status, shown under the account when signed in */
  status?: string
}

export function AccountBox({ auth, status }: Props) {
  const { t } = useI18n()
  const { user } = auth

  const signIn = async (credential: string) => {
    if (!(await auth.signIn(credential))) alert(t.account.failed)
  }

  if (!user) {
    return (
      <div className="account">
        <p className="account-pitch">{t.account.pitch}</p>
        <GoogleButton onCredential={signIn} />
      </div>
    )
  }

  return (
    <div className="account signed-in">
      {user.picture ? (
        <img className="account-avatar" src={user.picture} alt="" referrerPolicy="no-referrer" />
      ) : (
        <span className="account-avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</span>
      )}
      <span className="account-text">
        <span className="account-name">{user.name || user.email}</span>
        <span className="account-status">{status ?? user.email}</span>
      </span>
      <button type="button" className="link-btn" onClick={auth.signOut}>
        {t.account.signOut}
      </button>
    </div>
  )
}
