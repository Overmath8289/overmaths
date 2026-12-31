
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { verifySubscriptionPayment } from '../services/subscriptionApi'
import './PaymentCallback.css'

function PaymentCallback() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [status, setStatus] = useState('verifying')
  const [message, setMessage] = useState(
    'Please wait while we securely verify your payment.'
  )

  useEffect(() => {
    let mounted = true

    async function verifyPayment() {
      const reference =
        searchParams.get('reference') ||
        searchParams.get('trxref')

      if (!reference) {
        if (mounted) {
          setStatus('error')
          setMessage('No payment reference was returned. Please contact support if you were charged.')
        }
        return
      }

      try {
        const result = await verifySubscriptionPayment(reference)

        if (!mounted) return

        if (result.success) {
          setStatus('success')
          setMessage(
            'Your payment has been verified and your Premium access is active.'
          )
        } else {
          throw new Error(result.error || 'Payment verification was unsuccessful.')
        }
      } catch (error) {
        console.error('Payment callback verification error:', error)

        if (mounted) {
          setStatus('error')
          setMessage(
            error.message ||
            'We could not verify your payment. Please try again.'
          )
        }
      }
    }

    verifyPayment()

    return () => {
      mounted = false
    }
  }, [searchParams])

  return (
    <main className="payment-callback-page">
      <section className="payment-callback-card">
        <div className={`payment-callback-icon ${status}`}>
          {status === 'verifying'
            ? '...'
            : status === 'success'
              ? '✓'
              : '!'}
        </div>

        <span className="payment-callback-brand">
          OVERMATHS PREMIUM
        </span>

        <h1>
          {status === 'verifying'
            ? 'Verifying your payment'
            : status === 'success'
              ? 'Payment successful'
              : 'Verification needs attention'}
        </h1>

        <p>{message}</p>

        {status === 'verifying' && (
          <div className="payment-callback-loader" />
        )}

        {status === 'success' && (
          <button onClick={() => navigate('/premium', { replace: true })}>
            Continue to Premium
          </button>
        )}

        {status === 'error' && (
          <div className="payment-callback-actions">
            <button onClick={() => navigate('/premium-upgrade')}>
              Return to subscription
            </button>

            <button
              className="payment-callback-secondary"
              onClick={() => navigate('/dashboard')}
            >
              Go to Dashboard
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

export default PaymentCallback
