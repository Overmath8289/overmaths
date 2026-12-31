
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { hasPremiumAccess } from '../services/subscriptionApi'
import './PremiumRoute.css'

function PremiumRoute({ children }) {
  const [checking, setChecking] = useState(true)
  const [allowed, setAllowed] = useState(false)
  const [authenticated, setAuthenticated] = useState(true)
  const [accessError, setAccessError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let mounted = true

    async function checkPremiumAccess() {
      setChecking(true)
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

        if (result.error) {
          setAccessError(result.error)
          setChecking(false)
          return
        }

        setAllowed(result.isPremium)
        setChecking(false)
      } catch (error) {
        console.error('Premium route verification error:', error)

        if (mounted) {
          setAccessError(
            error?.message ||
              'We could not verify your Premium access.'
          )
          setChecking(false)
        }
      }
    }

    checkPremiumAccess()

    return () => {
      mounted = false
    }
  }, [attempt])

  if (checking) {
    return (
      <div className="premium-route-loading">
        <div className="premium-route-loader">
          <div className="premium-loader-orb" />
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
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background: '#080d1b',
          color: '#fff',
          fontFamily: 'Inter, sans-serif',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 440,
            padding: 32,
            borderRadius: 20,
            background: '#121a2d',
            textAlign: 'center',
          }}
        >
          <h2>Premium access couldn't be verified</h2>
          <p style={{ color: '#b4bfd2', lineHeight: 1.7 }}>
            We haven't changed your subscription. Please try
            verifying again.
          </p>

          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            style={{
              border: 0,
              borderRadius: 10,
              padding: '13px 24px',
              background: '#8054ed',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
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
