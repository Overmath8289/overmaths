
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  hasPremiumAccess,
  getSubscriptionPricing,
  initializeSubscriptionPayment,
} from '../services/subscriptionApi'
import './PremiumUpgrade.css'

function PremiumUpgrade() {
  const navigate = useNavigate()

  const [checking, setChecking] = useState(true)
  const [isPremium, setIsPremium] = useState(false)
  const [subscription, setSubscription] = useState(null)
  const [pricing, setPricing] = useState(null)
  const [pageError, setPageError] = useState('')
  const [paymentLoading, setPaymentLoading] = useState(false)

  useEffect(() => {
    let mounted = true

    async function loadPage() {
      try {
        const [access, price] = await Promise.all([
          hasPremiumAccess(),
          getSubscriptionPricing(),
        ])

        if (!mounted) return

        if (access.error) {
          throw new Error(access.error)
        }

        setIsPremium(access.isPremium)
        setSubscription(access.subscription)
        setPricing(price)
      } catch (error) {
        console.error('Premium upgrade loading error:', error)

        if (mounted) {
          setPageError(error.message || 'Unable to load subscription details.')
        }
      } finally {
        if (mounted) setChecking(false)
      }
    }

    loadPage()

    return () => {
      mounted = false
    }
  }, [])

  async function handleSubscribe() {
    if (paymentLoading || isPremium) return

    setPaymentLoading(true)
    setPageError('')

    try {
      const result = await initializeSubscriptionPayment()

      if (result.complimentary) {
        navigate('/premium', { replace: true })
        return
      }

      if (!result.authorization_url || !result.reference) {
        throw new Error('Paystack did not provide a valid checkout session.')
      }

      // Paystack hosts and processes the actual payment.
      window.location.assign(result.authorization_url)
    } catch (error) {
      console.error('Subscription initialization failed:', error)
      setPageError(
        error.message || 'Unable to start payment. Please try again.'
      )
      setPaymentLoading(false)
    }
  }

  const formatPrice = (price, currency = 'NGN') => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price)
  }

  if (checking) {
    return (
      <div className="premium-upgrade-page">
        <div className="premium-upgrade-container">
          <div className="premium-upgrade-badge">
            OVERMATHS PREMIUM
          </div>
          <h1>Preparing your Premium experience...</h1>
          <p className="premium-upgrade-description">
            Verifying your account and subscription details.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="premium-upgrade-page">
      <div className="premium-upgrade-glow" />

      <div className="premium-upgrade-container">
        <div className="premium-upgrade-badge">
          OVERMATHS PREMIUM
        </div>

        <h1>
          Your preparation
          <br />
          can go further.
        </h1>

        <p className="premium-upgrade-description">
          Unlock a smarter preparation experience built around
          your exam, your performance and your progress.
        </p>

        {isPremium && (
          <div className="premium-current-status">
            <div className="premium-current-status-badge">
              PREMIUM ACTIVE
            </div>

            <h2>You are already a Premium student.</h2>

            <p>
              Your Premium access is currently active.
              You do not need to subscribe again.
            </p>

            {subscription?.expires_at && (
              <p className="premium-expiry">
                Premium access expires on{' '}
                <strong>
                  {new Date(subscription.expires_at).toLocaleDateString()}
                </strong>
              </p>
            )}

            <button
              className="premium-upgrade-button"
              onClick={() => navigate('/premium')}
            >
              Continue to Premium <span>→</span>
            </button>
          </div>
        )}

        <div className="premium-feature-grid">
          <div>
            <span>🎯</span>
            <strong>Personal Exam Plan</strong>
            <p>
              Build a preparation journey around your target exam.
            </p>
          </div>

          <div>
            <span>◆</span>
            <strong>Advanced Practice</strong>
            <p>
              Practice more questions and focus on areas that need attention.
            </p>
          </div>

          <div>
            <span>◈</span>
            <strong>Performance Intelligence</strong>
            <p>
              Understand your accuracy, progress and weak topics.
            </p>
          </div>

          <div>
            <span>⚡</span>
            <strong>Daily Missions</strong>
            <p>
              Stay consistent with structured daily preparation.
            </p>
          </div>
        </div>

        {!isPremium && (
          <div className="premium-pricing-grid">
            <div className="premium-price-card featured">
              <span className="price-label">
                YOUR PREMIUM PLAN
              </span>

              <h2>Overmaths Premium</h2>

              <p>
                Full access to the Overmaths Premium learning
                and examination preparation experience.
              </p>

              {pricing && (
                <>
                  <div className="premium-live-price">
                    {formatPrice(pricing.price, pricing.currency)}
                  </div>

                  <p className="premium-duration">
                    {pricing.duration_days}{' '}
                    {pricing.duration_days === 1 ? 'day' : 'days'} of Premium access
                  </p>

                  {pricing.is_custom && (
                    <p className="premium-custom-note">
                      Your individually assigned subscription price.
                    </p>
                  )}
                </>
              )}

              {pageError && (
                <p className="premium-payment-error" role="alert">
                  {pageError}
                </p>
              )}

              <button
                className="premium-upgrade-button"
                onClick={handleSubscribe}
                disabled={paymentLoading || !pricing}
              >
                {paymentLoading
                  ? 'Preparing secure checkout...'
                  : pricing?.price === 0
                    ? 'Activate Premium'
                    : 'Subscribe Securely'}

                {!paymentLoading && <span>→</span>}
              </button>

              <p className="premium-secure-note">
                Secure payment processing by Paystack.
              </p>
            </div>
          </div>
        )}

        <button
          className="premium-return-button"
          onClick={() =>
            navigate(isPremium ? '/premium' : '/dashboard')
          }
        >
          Return to {isPremium ? 'Premium' : 'Dashboard'}
        </button>
      </div>
    </div>
  )
}

export default PremiumUpgrade
