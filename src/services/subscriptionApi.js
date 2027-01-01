
import { supabase } from '../supabaseClient'

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://overmaths.onrender.com'
).replace(/\/+$/, '')

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession()

  if (error) throw error

  const token = data?.session?.access_token

  if (!token) {
    throw new Error('Please sign in to continue.')
  }

  return token
}


async function apiRequest(path, options = {}) {
  const token = await getAccessToken();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok || payload.success === false) {
      throw new Error(
        payload.error || 'The request could not be completed.'
      );
    }

    return payload;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        'The server is taking too long to respond. Please try again.'
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

 


// ------------------------------------------------------------
// CURRENT PREMIUM STATUS
// ------------------------------------------------------------

export async function getCurrentPremiumStatus() {
  const payload = await apiRequest('/api/auth/me')

  if (typeof payload.is_premium !== 'boolean') {
    throw new Error('Invalid subscription status returned by server.')
  }

  return payload
}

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
      error: error.message,
    }
  }
}

export async function getCurrentAccess() {
  const result = await hasPremiumAccess()

  if (result.error) {
    return {
      status: 'error',
      ...result,
    }
  }

  return {
    status: result.isPremium ? 'premium' : 'free',
    ...result,
  }
}

// ------------------------------------------------------------
// STUDENT SUBSCRIPTION PRICING
// ------------------------------------------------------------

export async function getSubscriptionPricing() {
  const payload = await apiRequest('/subscription/pricing')

  if (
    !payload.pricing ||
    typeof payload.pricing.price !== 'number' ||
    !Number.isFinite(payload.pricing.price) ||
    typeof payload.pricing.duration_days !== 'number'
  ) {
    throw new Error('The subscription pricing returned is invalid.')
  }

  return payload.pricing
}

// ------------------------------------------------------------
// INITIALIZE PAYSTACK PAYMENT
// ------------------------------------------------------------

export async function initializeSubscriptionPayment() {
  return apiRequest('/subscription/payment/initialize', {
    method: 'POST',
    body: JSON.stringify({}),
  })
}

// ------------------------------------------------------------
// VERIFY PAYSTACK PAYMENT
// ------------------------------------------------------------

export async function verifySubscriptionPayment(reference) {
  if (!reference) {
    throw new Error('Payment reference is missing.')
  }

  return apiRequest('/subscription/payment/verify', {
    method: 'POST',
    body: JSON.stringify({ reference }),
  })
}
