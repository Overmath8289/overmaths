
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import './ResetPassword.css'

function ResetPassword() {
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [validSession, setValidSession] = useState(false)

  useEffect(() => {
    let active = true

    const checkRecoverySession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (error) throw error

        if (!active) return

        const session = data?.session
        const isRecovery =
          window.location.hash.includes('type=recovery')

        setValidSession(Boolean(session && isRecovery))
      } catch (error) {
        console.error('Recovery session error:', error)

        if (active) {
          setValidSession(false)
        }
      } finally {
        if (active) setCheckingSession(false)
      }
    }

    checkRecoverySession()

    return () => {
      active = false
    }
  }, [])

  const passwordRules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }

  const strongPassword = Object.values(passwordRules).every(Boolean)

  const passwordsMatch =
    password.length > 0 && password === confirmPassword

  const handlePasswordUpdate = async (e) => {
    e.preventDefault()
    setMessage('')

    if (!validSession) {
      setMessage('Your password reset link is invalid or expired. Request a new one.')
      return
    }

    if (!strongPassword) {
      setMessage('Please meet all password requirements.')
      return
    }

    if (!passwordsMatch) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      })

      if (error) throw error

      setSuccess(true)

      await supabase.auth.signOut()

      setTimeout(() => {
        navigate('/login', { replace: true })
      }, 2000)
    } catch (error) {
      console.error('PASSWORD UPDATE ERROR:', error)

      setMessage(
        error?.message ||
          'Something went wrong while updating your password.'
      )
    } finally {
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <div className="reset-page">
        <div className="reset-card">
          <p>Checking your password reset link...</p>
        </div>
      </div>
    )
  }

  if (!validSession && !success) {
    return (
      <div className="reset-page">
        <div className="reset-card">
          <div className="reset-logo">
            <img src="/images/overmaths-logo.png" alt="Overmaths Logo" />
          </div>

          <h1>Reset Link Expired</h1>

          <p className="reset-description">
            This password reset link is invalid or has expired.
            Please request a new password reset link.
          </p>

          <Link to="/forgot-password" className="back-login-btn">
            Request New Reset Link
          </Link>

          <div className="reset-brand">
            <span>Overmaths</span>
            <small>Smart Exam Practice</small>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="reset-page">
      <div className="reset-card">
        <div className="reset-logo">
          <img src="/images/overmaths-logo.png" alt="Overmaths Logo" />
        </div>

        {!success ? (
          <>
            <h1>Create New Password</h1>

            <p className="reset-description">
              Create a strong new password for your Overmaths account.
            </p>

            <form onSubmit={handlePasswordUpdate}>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="New Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              <div className="password-rules">
                {Object.entries({
                  length: 'At least 8 characters',
                  uppercase: 'One uppercase letter',
                  lowercase: 'One lowercase letter',
                  number: 'One number',
                  special: 'One special character',
                }).map(([rule, label]) => (
                  <p
                    key={rule}
                    className={passwordRules[rule] ? 'valid' : 'invalid'}
                  >
                    {passwordRules[rule] ? '✓' : '✗'} {label}
                  </p>
                ))}
              </div>

              <div className="password-input-wrapper">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  disabled={loading}
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <p className={passwordsMatch ? 'valid' : 'invalid'}>
                  {passwordsMatch
                    ? '✓ Passwords match'
                    : '✗ Passwords do not match'}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !strongPassword || !passwordsMatch}
              >
                {loading ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>

            {message && (
              <p className="reset-message" role="alert">
                {message}
              </p>
            )}

            <div className="reset-back">
              <Link to="/login">← Back to Sign In</Link>
            </div>
          </>
        ) : (
          <>
            <div className="success-icon">✓</div>

            <h1>Password Updated!</h1>

            <p className="reset-description">
              Your Overmaths password has been changed successfully.
            </p>

            <p className="reset-description">
              Redirecting you to the sign-in page...
            </p>

            <Link to="/login" className="back-login-btn">
              Sign In Now
            </Link>
          </>
        )}

        <div className="reset-brand">
          <span>Overmaths</span>
          <small>Smart Exam Practice</small>
        </div>
      </div>
    </div>
  )
}

export default ResetPassword
