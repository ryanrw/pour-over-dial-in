import { useCallback, useEffect, useState } from 'react'

export interface User {
  id: string
  email: string
  name: string
  picture: string
}

// Remember who's signed in so the app opens straight into their data offline.
const USER_KEY = 'pour-over-dial-in:user'

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

function saveUser(user: User | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  } catch {
    // ignore
  }
}

export function useAuth() {
  const [user, setUserState] = useState<User | null>(loadUser)

  const setUser = useCallback((next: User | null) => {
    saveUser(next)
    setUserState(next)
  }, [])

  // confirm the cookie is still good; when offline keep the remembered user
  useEffect(() => {
    let cancelled = false
    fetch('/api/auth/me')
      .then(async (res) => {
        if (cancelled) return
        if (res.ok) setUser((await res.json()) as User)
        else if (res.status === 401) setUser(null)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [setUser])

  /** `credential` is the ID token from the Google sign-in button. */
  const signIn = useCallback(
    async (credential: string): Promise<boolean> => {
      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ credential }),
        })
        if (!res.ok) return false
        setUser((await res.json()) as User)
        return true
      } catch {
        return false
      }
    },
    [setUser],
  )

  const signOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    window.google?.accounts.id.disableAutoSelect()
    setUser(null)
  }, [setUser])

  /** The server says the session is gone (expired or signed out elsewhere). */
  const expired = useCallback(() => setUser(null), [setUser])

  return { user, signIn, signOut, expired }
}

export type Auth = ReturnType<typeof useAuth>

// --- Google Identity Services ---------------------------------------------

interface GoogleId {
  initialize(config: { client_id: string; callback: (r: { credential: string }) => void }): void
  renderButton(
    el: HTMLElement,
    options: { theme?: string; size?: string; text?: string; shape?: string; width?: number; locale?: string },
  ): void
  disableAutoSelect(): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

let gisPromise: Promise<GoogleId> | null = null

export function loadGoogleId(): Promise<GoogleId> {
  gisPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error('no gis')))
    script.onerror = () => {
      gisPromise = null
      reject(new Error('gis failed to load'))
    }
    document.head.appendChild(script)
  })
  return gisPromise
}
