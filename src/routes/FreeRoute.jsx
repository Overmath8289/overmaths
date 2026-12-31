import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { LoaderCircle, ShieldAlert } from 'lucide-react'
import { hasPremiumAccess } from '../services/subscriptionApi'

function FreeRoute() {
  const [loading, setLoading] = useState(true)
  const [isPremium, setIsPremium] = useState(false)
  const [error, setError] = useState('')

  const checkAccess = useCallback(async () => {
    setLoading(true)
    setError('')

    const result = await hasPremiumAccess()

    if (result?.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    setIsPremium(result?.isPremium === true)
    setLoading(false)
  }, [])

  useEffect(() => {
    checkAccess()
  }, [checkAccess])

  if (loading) {
    return (
      <div className="route-loading">
        <LoaderCircle className="route-loading-icon" size={30} />
        <p>Verifying your account access...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="route-error">
        <ShieldAlert size={32} />
        <h2>Unable to verify access</h2>
        <p>{error}</p>
        <button onClick={checkAccess}>Try again</button>
      </div>
    )
  }

  if (isPremium) {
    return <Navigate to="/premium" replace />
  }

  return <Outlet />
}

export default FreeRoute