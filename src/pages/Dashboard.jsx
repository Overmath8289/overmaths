
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, LoaderCircle } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { signOutUser } from '../authManager'
import { hasPremiumAccess } from '../services/subscriptionApi'
import './Dashboard.css'

const advertisements = [
  {
    eyebrow: 'YOUR EXAM. YOUR STRATEGY.',
    title: 'Stop preparing blindly.',
    highlight: 'Start preparing intelligently.',
    description:
      'Unlock personalised exam preparation, performance insights and a smarter way to study.',
    tag: 'PERSONALISED PREPARATION',
  },
  {
    eyebrow: 'KNOW WHERE YOU STAND.',
    title: 'Discover what you really know.',
    highlight: 'Improve what you do not.',
    description:
      'Premium helps you identify weak topics and focus your energy where it matters most.',
    tag: 'SMART PERFORMANCE ANALYTICS',
  },
  {
    eyebrow: 'MAKE EVERY STUDY SESSION COUNT.',
    title: 'Your preparation deserves',
    highlight: 'a better strategy.',
    description:
      'Get daily learning missions, revision guidance and intelligent study support.',
    tag: 'YOUR PERSONAL LEARNING ADVANTAGE',
  },
]

const lockedFeatures = [
  {
    id: 'mock-exams',
    icon: '▤',
    name: 'Mock Examinations',
    category: 'EXAM EXPERIENCE',
    description:
      'Take structured examinations with exam-style timing, questions and performance reports.',
    benefit: 'Practise under realistic examination conditions.',
  },
  {
    id: 'ai-coach',
    icon: '✦',
    name: 'AI Study Coach',
    category: 'PERSONALISED LEARNING',
    description:
      'Get intelligent learning guidance, explanations and support based on your study progress.',
    benefit: 'Have a learning companion available when you need help.',
  },
  {
    id: 'revision',
    icon: '↻',
    name: 'Revision Centre',
    category: 'SMART REVISION',
    description:
      'Revisit difficult topics, review mistakes and strengthen areas that need more attention.',
    benefit: 'Turn mistakes into stronger understanding.',
  },
  {
    id: 'analytics',
    icon: '▥',
    name: 'Performance Analytics',
    category: 'YOUR PROGRESS',
    description:
      'Explore your learning patterns, topic mastery, performance trends and exam readiness.',
    benefit: 'Understand your progress beyond your score.',
  },
  {
    id: 'missions',
    icon: '⚡',
    name: 'Daily Missions',
    category: 'DAILY PREPARATION',
    description:
      'Receive focused learning activities designed to help you stay consistent.',
    benefit: 'Know what to work on each day.',
  },
  {
    id: 'battle',
    icon: '♜',
    name: 'Battle Arena',
    category: 'LEARNING CHALLENGES',
    description:
      'Challenge yourself through competitive learning activities and test your knowledge.',
    benefit: 'Make learning more engaging and challenging.',
  },
  {
    id: 'exam-planner',
    icon: '◷',
    name: 'Personal Exam Planner',
    category: 'EXAM STRATEGY',
    description:
      'Organise your preparation around your examination goals and important dates.',
    benefit: 'Build a more organised preparation plan.',
  },
  {
    id: 'achievements',
    icon: '◇',
    name: 'Achievements & Streaks',
    category: 'YOUR MOTIVATION',
    description:
      'Track milestones, celebrate consistency and see how far your preparation has taken you.',
    benefit: 'Stay motivated as you make progress.',
  },
]

function Dashboard() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [accessError, setAccessError] = useState('')
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [activeAd, setActiveAd] = useState(0)
  const [selectedFeature, setSelectedFeature] = useState(null)

  // AUTHENTICATION AND ACCOUNT ACCESS

  useEffect(() => {
    let mounted = true

    async function loadDashboard() {
      try {
        const {
          data: { session },
          error: authError,
        } = await supabase.auth.getSession()

        if (authError) throw authError

        if (!session?.user) {
          navigate('/login', { replace: true })
          return
        }

        const { data: profileData, error: profileError } =
          await supabase
            .from('users')
            .select('id, full_name, learning_route, exam_type')
            .eq('auth_user_id', session.user.id)
            .maybeSingle()

        if (profileError) throw profileError

        if (!profileData) {
          navigate('/student-profile', { replace: true })
          return
        }

        if (!mounted) return

        setProfile(profileData)

        // Verify access through the central subscription service.
        const premiumResult = await hasPremiumAccess()

        if (!mounted) return

        if (premiumResult?.error) {
          throw new Error(
            'We could not verify your subscription. Please try again.'
          )
        }

        if (premiumResult?.isPremium === true) {
          navigate('/premium', { replace: true })
          return
        }
      } catch (error) {
        console.error('Free dashboard access error:', error)

        if (mounted) {
          setAccessError(
            error?.message ||
              'We could not verify your account. Please try again.'
          )
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      mounted = false
    }
  }, [navigate])

  // ROTATING ADVERTISEMENTS

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveAd((current) => (current + 1) % advertisements.length)
    }, 6000)

    return () => window.clearInterval(interval)
  }, [])

  // CLOSE FEATURE INFORMATION WITH ESCAPE

  useEffect(() => {
    if (!selectedFeature) return

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setSelectedFeature(null)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }
  }, [selectedFeature])

  // LOGOUT

  async function handleLogout() {
    if (logoutLoading) return

    setLogoutLoading(true)
    setLogoutError('')

    try {
      await signOutUser()

      // Only navigate after Supabase confirms sign-out.
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('LOGOUT ERROR:', error)

      setLogoutError(
        'We could not sign you out. Please check your connection and try again.'
      )
    } finally {
      setLogoutLoading(false)
    }
  }

  // LOADING STATE

  if (loading) {
    return (
      <div className="dashboard-page dashboard-state">
        <div className="dashboard-loader">
          <div className="loader-orb" />
          <p>Preparing your learning space...</p>
        </div>
      </div>
    )
  }

  // ACCESS ERROR

  if (accessError) {
    return (
      <div className="dashboard-page dashboard-state">
        <div className="dashboard-error-card">
          <span className="error-symbol">!</span>
          <h2>We couldn't open your dashboard</h2>
          <p>{accessError}</p>
          <button onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </div>
    )
  }

  const fullName = profile?.full_name || 'Student'
  const firstName = fullName.trim().split(/\s+/)[0] || 'Student'

  const isUniversity = profile?.learning_route === 'university'

  const examName = isUniversity
    ? 'University Learning'
    : `${profile?.exam_type || 'UTME'} Preparation`

  const openUpgrade = () => navigate('/premium-upgrade')

  const openFeature = (feature) => {
    setSelectedFeature(feature)
  }

  return (
    <div className="dashboard-page">

      {/* HEADER */}

      <header className="dashboard-header">
        <button
          type="button"
          className="dashboard-brand"
          onClick={() => navigate('/dashboard')}
          aria-label="Overmaths dashboard"
        >
          <img src="/images/overmaths-logo.png" alt="Overmaths" />
        </button>

        <div className="dashboard-header-right">
          <span className="free-plan-label">FREE PLAN</span>

          <button
            type="button"
            className="dashboard-profile"
            onClick={() => navigate('/student-profile')}
            aria-label="Open student profile"
          >
            <span className="profile-avatar">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <span className="profile-name">{firstName}</span>
            <span className="profile-chevron">⌄</span>
          </button>

          <button
            type="button"
            className="dashboard-logout"
            onClick={handleLogout}
            disabled={logoutLoading}
          >
            {logoutLoading ? (
              <LoaderCircle className="login-spinner" size={16} />
            ) : (
              <LogOut size={16} />
            )}
            {logoutLoading ? 'Signing out...' : 'Logout'}
          </button>
        </div>
      </header>

      {/* LOGOUT ERROR */}

      {logoutError && (
        <div
          role="alert"
          style={{
            maxWidth: '1160px',
            width: '90%',
            margin: '15px auto 0',
            padding: '12px 16px',
            border: '1px solid rgba(255,120,120,.3)',
            borderRadius: '9px',
            color: '#ffaaaa',
            background: 'rgba(255,100,100,.08)',
            fontSize: '12px',
          }}
        >
          {logoutError}
        </div>
      )}

      <main className="dashboard-main">

        {/* WELCOME */}

        <section className="dashboard-welcome">
          <div>
            <p className="dashboard-eyebrow">STUDENT LEARNING SPACE</p>
            <h1>
              Welcome back, <span>{firstName}.</span>
            </h1>
            <p className="dashboard-subtitle">
              Your {examName} journey continues here.
            </p>
          </div>

          <div className="welcome-status">
            <span className="status-dot" />
            Free membership
          </div>
        </section>

        {/* FIRST PREMIUM ADVERTISEMENT */}

        <section className="premium-ad-card">
          <div className="premium-ad-content" key={activeAd}>
            <span className="premium-ad-badge">
              ✦ OVERMATHS PREMIUM
            </span>

            <p className="premium-ad-eyebrow">
              {advertisements[activeAd].eyebrow}
            </p>

            <h2>
              {advertisements[activeAd].title}
              <span>{advertisements[activeAd].highlight}</span>
            </h2>

            <p className="premium-ad-description">
              {advertisements[activeAd].description}
            </p>

            <button
              type="button"
              className="premium-ad-button"
              onClick={openUpgrade}
            >
              Explore Premium <span>→</span>
            </button>

            <div className="premium-ad-dots" aria-label="Advertisement slides">
              {advertisements.map((ad, index) => (
                <button
                  key={ad.eyebrow}
                  type="button"
                  className={activeAd === index ? 'active' : ''}
                  onClick={() => setActiveAd(index)}
                  aria-label={`Show advertisement ${index + 1}`}
                />
              ))}
            </div>
          </div>

          <div className="premium-ad-visual" aria-hidden="true">
            <div className="ad-orbit orbit-a" />
            <div className="ad-orbit orbit-b" />
            <div className="ad-core">
              <span>✦</span>
              <strong>PREMIUM</strong>
              <small>YOUR ADVANTAGE</small>
            </div>
            <span className="ad-floating-tag tag-one">SMART STUDY</span>
            <span className="ad-floating-tag tag-two">YOUR NEXT LEVEL</span>
          </div>
        </section>

        {/* FREE ACCESS */}

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">YOUR AVAILABLE ACCESS</p>
              <h2>Continue Learning</h2>
            </div>
            <span className="section-note">FREE ACCESS</span>
          </div>

          <button
            type="button"
            className="free-practice-card"
            onClick={() => navigate('/practice')}
          >
            <div className="free-practice-icon">✎</div>
            <div className="free-practice-copy">
              <span>AVAILABLE ON YOUR PLAN</span>
              <strong>Practice Questions</strong>
              <p>
                Continue practising and strengthen your understanding
                with the available free practice experience.
              </p>
            </div>
            <span className="free-practice-arrow">→</span>
          </button>
        </section>

        {/* SECOND ADVERTISEMENT */}

        <section className="inline-premium-promo">
          <div>
            <span>✦ A BETTER WAY TO PREPARE</span>
            <h2>
              Don't just study.
              <strong>Study with a strategy.</strong>
            </h2>
            <p>
              Unlock the tools that help you understand your progress
              and prepare with purpose.
            </p>
          </div>
          <button type="button" onClick={openUpgrade}>
            Upgrade now <span>→</span>
          </button>
        </section>

        {/* LOCKED FEATURES */}

        <section className="dashboard-section locked-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">THE COMPLETE EXPERIENCE</p>
              <h2>Explore Premium Features</h2>
              <p className="locked-intro">
                Select a feature to discover what you can unlock with Premium.
              </p>
            </div>
            <span className="locked-label">PREMIUM ACCESS</span>
          </div>

          <div className="locked-feature-grid">
            {lockedFeatures.map((feature) => (
              <button
                type="button"
                className="locked-feature-card"
                key={feature.id}
                onClick={() => openFeature(feature)}
              >
                <span className="locked-feature-icon">{feature.icon}</span>
                <span className="locked-feature-category">
                  {feature.category}
                </span>
                <strong>{feature.name}</strong>
                <span className="locked-feature-footer">
                  <span>Explore feature</span>
                  <span className="locked-feature-arrow">→</span>
                </span>
                <span className="locked-feature-lock">✦</span>
              </button>
            ))}
          </div>
        </section>

        {/* THIRD ADVERTISEMENT */}

        <section className="premium-wide-banner">
          <div className="banner-decoration">✦</div>
          <div>
            <span>YOUR NEXT LEVEL STARTS HERE</span>
            <h2>Make your preparation count.</h2>
            <p>
              Get more from every question, every revision session
              and every day before your examination.
            </p>
          </div>
          <button type="button" onClick={openUpgrade}>
            Unlock the full experience <span>→</span>
          </button>
        </section>

      </main>

      {/* FOOTER */}

      <footer className="dashboard-footer">
        <span>© 2026 Overmaths</span>
        <span>Learn smarter. Prepare better.</span>
      </footer>

      {/* FULL-SCREEN FEATURE INFORMATION */}

      {selectedFeature && (
        <div
          className="feature-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feature-overlay-title"
        >
          <div className="feature-overlay-header">
            <button
              type="button"
              className="overlay-brand"
              onClick={() => setSelectedFeature(null)}
            >
              <img src="/images/overmaths-logo.png" alt="Overmaths" />
            </button>

            <button
              type="button"
              className="overlay-close"
              onClick={() => setSelectedFeature(null)}
              aria-label="Close feature information"
            >
              ×
            </button>
          </div>

          <div className="feature-overlay-content">
            <span className="overlay-premium-label">
              ✦ OVERMATHS PREMIUM FEATURE
            </span>

            <div className="overlay-feature-icon">
              {selectedFeature.icon}
            </div>

            <p className="section-kicker">
              {selectedFeature.category}
            </p>

            <h1 id="feature-overlay-title">
              {selectedFeature.name}
            </h1>

            <p className="overlay-description">
              {selectedFeature.description}
            </p>

            <div className="overlay-benefit">
              <span>YOUR ADVANTAGE</span>
              <strong>{selectedFeature.benefit}</strong>
            </div>

            <button
              type="button"
              className="overlay-upgrade-button"
              onClick={openUpgrade}
            >
              Unlock this feature <span>→</span>
            </button>

            <button
              type="button"
              className="overlay-back-button"
              onClick={() => setSelectedFeature(null)}
            >
              Back to dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
