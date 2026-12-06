import { useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext'
import {
  AUTH_EXPIRED_EVENT,
  clearStoredAuth,
  getStoredAuth,
  storeAuth,
} from '../function/utils/authStorage'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredAuth()?.user || null)

  useEffect(() => {
    const handleAuthExpired = () => {
      setUser(null)
      clearStoredAuth()
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
  }, [])

  useEffect(() => {
    if (!user) return

    const token = getStoredAuth()?.token
    const payload = token?.split('.')[1]
    if (!payload) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      return
    }

    let expiration
    try {
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
      const paddedBase64 = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '=')
      expiration = JSON.parse(atob(paddedBase64)).exp
    } catch {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      return
    }

    if (!Number.isFinite(expiration)) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      return
    }

    const timeout = window.setTimeout(
      () => window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT)),
      Math.max(0, expiration * 1000 - Date.now()),
    )
    return () => window.clearTimeout(timeout)
  }, [user])

  const login = (nextUser, token) => {
    setUser(nextUser)
    storeAuth(nextUser, token)
  }
  const logout = () => {
    setUser(null)
    clearStoredAuth()
  }
  const value = useMemo(() => ({ user, login, logout }), [user])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
