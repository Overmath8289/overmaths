
import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { hasPremiumAccess } from '../services/subscriptionApi'

function FreeRoute() {
  const [checking, setChecking] = useState(true)
  const [isPremium, setIsPremium] = useState(false)
  const [accessError, setAccessError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let mounted = true

    async function checkAccess() {
      setChecking(true)
      setAccessError('')

      const result = await hasPremiumAccess()

      if (!mounted) return

      if (result.error) {
        setAccessError(result.error)
        setChecking(false)
        return
      }

      setIsPremium(result.isPremium)
      setChecking(false)
    }

    checkAccess()

    return () => {
      mounted = false
    }
  }, [attempt])

  if (checking) {
    return (
      <div className="dashboard-page dashboard-loading">
        <div className="dashboard-loader">
          <div className="loader-orb" />
          <p>Checking your account...</p>
        </div>
      </div>
    )
  }

  if (accessError) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background: '#f4f6fb',
          fontFamily: 'Inter, sans-serif',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 440,
            padding: 32,
            borderRadius: 20,
            background: '#fff',
            textAlign: 'center',
            boxShadow: '0 12px 40px rgba(20,30,60,0.08)',
          }}
        >
          <h2>We couldn't verify your subscription</h2>
          <p style={{ color: '#68738a', lineHeight: 1.7 }}>
            Your account access has not been changed. Please check
            your connection and try again.
          </p>

          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            style={{
              border: 0,
              borderRadius: 10,
              padding: '13px 24px',
              background: '#6938df',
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

  if (isPremium) {
    return <Navigate to="/premium" replace />
  }

  return <Outlet />
}

export default FreeRoute
