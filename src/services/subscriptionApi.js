
import { supabase } from '../supabaseClient'

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  'https://overmaths.onrender.com'

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession()

  if (error) throw error

  const token = data?.session?.access_token

  if (!token) {
    throw new Error('No active Supabase session.')
  }

  return token
}

/**
 * Returns the backend's original subscription response.
 * Throws when the account cannot be verified.
 */
export async function getCurrentPremiumStatus() {
  const token = await getAccessToken()

  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      payload?.error || 'Unable to verify account access.'
    )
  }

  if (typeof payload?.is_premium !== 'boolean') {
    throw new Error(
      'The server returned an invalid subscription status. Please try again.'
    )
  }

  return payload
}

/**
 * Shared access check used by Login, FreeRoute and PremiumRoute.
 *
 * A failed check returns an error. It never guesses the user's plan.
 */
export async function hasPremiumAccess() {
  try {
    const access = await getCurrentPremiumStatus()

    return {
      isPremium: access.is_premium === true,
      subscription:
        access.premium_subscription ||
        access.subscription ||
        null,
      error: null,
    }
  } catch (error) {
    console.error('Premium access check failed:', error)

    return {
      isPremium: false,
      subscription: null,
      error:
        error?.message ||
        'Unable to verify Premium access. Please try again.',
    }
  }
}

/**
 * Consistent access helper for other parts of the application.
 */
export async function getCurrentAccess() {
  const result = await hasPremiumAccess()

  if (result.error) {
    return {
      status: 'error',
      isPremium: false,
      subscription: null,
      error: result.error,
    }
  }

  return {
    status: result.isPremium ? 'premium' : 'free',
    isPremium: result.isPremium,
    subscription: result.subscription,
    error: null,
  }
}
