
import { supabase } from './supabaseClient'

const INACTIVITY_LIMIT = 30 * 60 * 1000

let inactivityTimer = null
let activityHandler = null
let isSigningOut = false

const ACTIVITY_EVENTS = [
  'mousemove',
  'mousedown',
  'keydown',
  'scroll',
  'touchstart',
  'click',
]

export async function getCurrentUser() {
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error) throw error

    return user || null
  } catch (error) {
    console.error('Authentication error:', error)
    return null
  }
}

export async function signOutUser() {
  if (isSigningOut) return

  isSigningOut = true

  try {
    const { error } = await supabase.auth.signOut()

    if (error) throw error

    stopInactivityTimer()

    return true
  } catch (error) {
    console.error('Logout error:', error)
    throw error
  } finally {
    isSigningOut = false
  }
}

function resetInactivityTimer() {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer)
  }

  inactivityTimer = setTimeout(async () => {
    try {
      await signOutUser()

      window.location.replace('/login?reason=timeout')
    } catch (error) {
      console.error('Automatic logout error:', error)

      // Do not pretend the user has logged out.
      // Allow the timer to be restarted by activity.
      resetInactivityTimer()
    }
  }, INACTIVITY_LIMIT)
}

export function startInactivityTimer() {
  stopInactivityTimer()

  activityHandler = () => {
    resetInactivityTimer()
  }

  ACTIVITY_EVENTS.forEach((event) => {
    window.addEventListener(event, activityHandler, {
      passive: true,
    })
  })

  resetInactivityTimer()
}

export function stopInactivityTimer() {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer)
    inactivityTimer = null
  }

  if (activityHandler) {
    ACTIVITY_EVENTS.forEach((event) => {
      window.removeEventListener(event, activityHandler)
    })

    activityHandler = null
  }
}
