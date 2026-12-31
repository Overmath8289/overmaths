
import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { LoaderCircle, ShieldAlert } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { hasPremiumAccess } from '../services/subscriptionApi'
import './PremiumRoute.css'

function PremiumRoute({ children }) {
  const [checking, setChecking] = useState(true)
  const [allowed, setAllowed] = useState(false)
  const [authenticated, setAuthenticated] = useState(true)
  const [accessError, setAccessError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const checkPremiumAccess = useCallback(async () => {
    setChecking(true)
    setAllowed(false)
    setAccessError('')

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError) throw sessionError

      if (!session?.user) {
        setAuthenticated(false)
        setChecking(false)
        return
      }

      setAuthenticated(true)

      const result = await hasPremiumAccess()

      if (result?.error) {
        throw new Error(result.error)
      }

      setAllowed(result?.isPremium === true)
    } catch (error) {
      console.error('Premium route verification error:', error)
      setAllowed(false)
      setAccessError(
        error?.message || 'We could not verify your Premium access.'
      )
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true

    async function verify() {
      setChecking(true)
      setAllowed(false)
      setAccessError('')

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError) throw sessionError

        if (!session?.user) {
          if (mounted) {
            setAuthenticated(false)
            setChecking(false)
          }
          return
        }

        if (mounted) setAuthenticated(true)

        const result = await hasPremiumAccess()

        if (!mounted) return

        if (result?.error) {
          throw new Error(result.error)
        }

        setAllowed(result?.isPremium === true)
      } catch (error) {
        console.error('Premium route verification error:', error)

        if (mounted) {
          setAllowed(false)
          setAccessError(
            error?.message || 'We could not verify your Premium access.'
          )
        }
      } finally {
        if (mounted) setChecking(false)
      }
    }

    verify()

    return () => {
      mounted = false
    }
  }, [attempt])

  if (checking) {
    return (
      <div className="premium-route-loading">
        <div className="premium-route-loader">
          <LoaderCircle className="premium-route-spinner" size={32} />
          <p>Verifying Premium access...</p>
        </div>
      </div>
    )
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />
  }

  if (accessError) {
    return (
      <div className="premium-route-error">
        <div className="premium-route-error-card">
          <ShieldAlert size={34} />
          <h2>Premium access couldn't be verified</h2>
          <p>
            We haven't changed your subscription. Please try verifying
            again.
          </p>
          <button
            type="button"
            onClick={() => setAttempt(value => value + 1)}
          >
            Retry verification
          </button>
        </div>
      </div>
    )
  }

  if (!allowed) {
    return <Navigate to="/premium-upgrade" replace />
  }

  return children
}

export default PremiumRoute
