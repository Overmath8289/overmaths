
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import './StudentProfile.css'

const steps = [
  { number: '01', label: 'About you' },
  { number: '02', label: 'Learning path' },
  { number: '03', label: 'Exam details' },
  { number: '04', label: 'Confirmation' },
]

function StudentProfile() {
  const navigate = useNavigate()
  const redirectTimer = useRef(null)

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('error')
  const [step, setStep] = useState(1)

  const [fullName, setFullName] = useState('')
  const [nickname, setNickname] = useState('')
  const [learningRoute, setLearningRoute] = useState('')
  const [examType, setExamType] = useState('')

  useEffect(() => {
    let mounted = true

    async function loadProfile() {
      try {
        const {
          data: { user: currentUser },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !currentUser) {
          navigate('/login', { replace: true })
          return
        }

        if (!mounted) return

        setUser(currentUser)
        setFullName(
          currentUser.user_metadata?.full_name || ''
        )
        setNickname(
          currentUser.user_metadata?.nickname || ''
        )

        const {
          data: profile,
          error: profileError,
        } = await supabase
          .from('users')
          .select(`
            id,
            auth_user_id,
            email,
            full_name,
            learning_route,
            exam_type
          `)
          .eq('auth_user_id', currentUser.id)
          .maybeSingle()

        if (profileError) {
          throw profileError
        }

        if (!mounted) return

        if (profile) {
          setFullName(profile.full_name || '')
          setLearningRoute(profile.learning_route || '')
          setExamType(profile.exam_type || '')
        }
      } catch (error) {
        console.error('PROFILE LOAD ERROR:', error)

        if (mounted) {
          setMessage(
            'We could not load your profile. Please refresh and try again.'
          )
          setMessageType('error')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      mounted = false
      if (redirectTimer.current) {
        clearTimeout(redirectTimer.current)
      }
    }
  }, [navigate])

  const showMessage = (text, type = 'error') => {
    setMessage(text)
    setMessageType(type)
  }

  const nextStep = () => {
    setMessage('')

    if (step === 1) {
      if (!fullName.trim()) {
        showMessage('Please enter your full name.')
        return
      }

      if (!nickname.trim()) {
        showMessage('Please choose a nickname.')
        return
      }
    }

    if (step === 2 && !learningRoute) {
      showMessage('Please select your learning path.')
      return
    }

    if (step === 3 && learningRoute === 'olevel' && !examType) {
      showMessage('Please select your examination.')
      return
    }

    setStep(current => Math.min(current + 1, 4))
  }

  const previousStep = () => {
    setMessage('')
    setStep(current => Math.max(current - 1, 1))
  }

  const saveProfile = async () => {
    if (!user || saving) return

    setMessage('')
    setSaving(true)

    try {
      const cleanName = fullName.trim()
      const cleanNickname = nickname.trim()

      const { error: profileError } = await supabase
        .from('users')
        .upsert(
          {
            auth_user_id: user.id,
            email: user.email,
            full_name: cleanName,
            learning_route: learningRoute,
            exam_type: learningRoute === 'olevel' ? examType : null,
          },
          { onConflict: 'auth_user_id' }
        )

      if (profileError) throw profileError

      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: cleanName,
          nickname: cleanNickname,
        },
      })

      if (authError) throw authError

      showMessage('Your profile has been saved successfully.', 'success')

      redirectTimer.current = setTimeout(() => {
        navigate('/dashboard', { replace: true })
      }, 900)
    } catch (error) {
      console.error('SAVE PROFILE ERROR:', error)

      showMessage(
        error?.message ||
          'Unable to save your profile. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="profile-loading">
        <div className="profile-spinner" />
        <p>Preparing your learning experience...</p>
      </div>
    )
  }

  const learningPathLabel =
    learningRoute === 'olevel'
      ? 'O-Level / Entrance'
      : 'University'

  return (
    <div className="student-profile-page">
      <div className="profile-background-glow profile-glow-one" />
      <div className="profile-background-glow profile-glow-two" />

      <header className="profile-header">
        <a href="/" className="profile-brand" aria-label="Overmaths home">
          <img src="/images/overmaths-logo.png" alt="Overmaths" />
        </a>

        <div className="profile-header-note">
          <span className="profile-header-dot" />
          STUDENT ONBOARDING
        </div>
      </header>

      <main className="profile-main">
        <section className="profile-intro">
          <div className="profile-eyebrow">
            <span />
            YOUR LEARNING JOURNEY STARTS HERE
          </div>

          <h1>
            Let's make learning
            <br />
            <span>personal.</span>
          </h1>

          <p>
            A few quick details will help us shape your Overmaths
            experience around your goals, your examination and the
            way you learn.
          </p>
        </section>

        <section className="profile-workspace">
          <div className="profile-progress-header">
            <div>
              <span className="profile-progress-caption">
                PROFILE SETUP
              </span>
              <strong>Step {step} of 4</strong>
            </div>

            <span className="profile-progress-percent">
              {step * 25}% complete
            </span>
          </div>

          <div
            className="profile-progress-track"
            role="progressbar"
            aria-valuenow={step * 25}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Profile setup progress"
          >
            <div
              className="profile-progress-fill"
              style={{ width: `${step * 25}%` }}
            />
          </div>

          <nav className="profile-step-navigation" aria-label="Profile steps">
            {steps.map((item, index) => {
              const stepNumber = index + 1
              const completed = stepNumber < step
              const active = stepNumber === step

              return (
                <div
                  className={`profile-step-indicator ${
                    active ? 'is-active' : ''
                  } ${completed ? 'is-complete' : ''}`}
                  key={item.number}
                >
                  <span className="profile-step-indicator-number">
                    {completed ? '✓' : item.number}
                  </span>
                  <span className="profile-step-indicator-label">
                    {item.label}
                  </span>
                </div>
              )
            })}
          </nav>

          <div className="profile-card">
            {step === 1 && (
              <div className="profile-step" key="step-one">
                <div className="profile-step-heading">
                  <div className="profile-step-icon">01</div>
                  <div>
                    <span className="profile-section-kicker">
                      LET'S GET ACQUAINTED
                    </span>
                    <h2>Tell us about yourself</h2>
                    <p>
                      What should we know about the person behind the
                      learning journey?
                    </p>
                  </div>
                </div>

                <div className="profile-fields">
                  <div className="profile-field">
                    <label htmlFor="profile-full-name">Full name</label>
                    <input
                      id="profile-full-name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Alex Johnson"
                      value={fullName}
                      onChange={event => setFullName(event.target.value)}
                    />
                    <small>Use the name you want associated with your account.</small>
                  </div>

                  <div className="profile-field">
                    <label htmlFor="profile-nickname">Preferred name</label>
                    <input
                      id="profile-nickname"
                      type="text"
                      placeholder="What should we call you?"
                      value={nickname}
                      onChange={event => setNickname(event.target.value)}
                    />
                    <small>
                      Your preferred name can appear in greetings and
                      learning messages.
                    </small>
                  </div>
                </div>

                <div className="profile-tip">
                  <span className="profile-tip-icon">✦</span>
                  <p>
                    Your learning experience should feel like yours.
                    Let's start with the basics.
                  </p>
                </div>

                {message && (
                  <p className={`profile-message ${messageType}`} role="alert">
                    {message}
                  </p>
                )}

                <div className="profile-actions">
                  <button
                    type="button"
                    className="profile-primary-button"
                    onClick={nextStep}
                  >
                    Continue <span>→</span>
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="profile-step" key="step-two">
                <div className="profile-step-heading">
                  <div className="profile-step-icon">02</div>
                  <div>
                    <span className="profile-section-kicker">
                      CHOOSE YOUR DIRECTION
                    </span>
                    <h2>What's your learning path?</h2>
                    <p>
                      Select the option that best describes what you
                      are currently studying for.
                    </p>
                  </div>
                </div>

                <div className="profile-choice-list">
                  <button
                    type="button"
                    className={`profile-choice-card ${
                      learningRoute === 'olevel' ? 'selected' : ''
                    }`}
                    aria-pressed={learningRoute === 'olevel'}
                    onClick={() => setLearningRoute('olevel')}
                  >
                    <span className="profile-choice-icon">O</span>
                    <span className="profile-choice-copy">
                      <strong>O-Level & Entrance Examinations</strong>
                      <small>JAMB, WAEC, NECO and NABTEB</small>
                      <span className="profile-choice-description">
                        Prepare for secondary school and university
                        entrance examinations.
                      </span>
                    </span>
                    <span className="profile-choice-check">
                      {learningRoute === 'olevel' ? '✓' : ''}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`profile-choice-card ${
                      learningRoute === 'university' ? 'selected' : ''
                    }`}
                    aria-pressed={learningRoute === 'university'}
                    onClick={() => setLearningRoute('university')}
                  >
                    <span className="profile-choice-icon university">U</span>
                    <span className="profile-choice-copy">
                      <strong>University Learning</strong>
                      <small>University courses and subjects</small>
                      <span className="profile-choice-description">
                        Practise and strengthen your knowledge across
                        university-level subjects.
                      </span>
                    </span>
                    <span className="profile-choice-check">
                      {learningRoute === 'university' ? '✓' : ''}
                    </span>
                  </button>
                </div>

                {message && (
                  <p className={`profile-message ${messageType}`} role="alert">
                    {message}
                  </p>
                )}

                <div className="profile-actions">
                  <button
                    type="button"
                    className="profile-back-button"
                    onClick={previousStep}
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="profile-primary-button"
                    onClick={nextStep}
                  >
                    Continue <span>→</span>
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="profile-step" key="step-three">
                <div className="profile-step-heading">
                  <div className="profile-step-icon">03</div>
                  <div>
                    <span className="profile-section-kicker">
                      YOUR STUDY DETAILS
                    </span>
                    <h2>
                      {learningRoute === 'university'
                        ? 'Your university journey'
                        : 'Which exam are you preparing for?'}
                    </h2>
                    <p>
                      {learningRoute === 'university'
                        ? 'You can configure your course and subjects from your dashboard.'
                        : 'Choose your examination so we can align your practice with your goal.'}
                    </p>
                  </div>
                </div>

                {learningRoute === 'olevel' ? (
                  <div className="profile-field profile-exam-field">
                    <label htmlFor="profile-exam-type">
                      SELECT YOUR EXAMINATION
                    </label>
                    <select
                      id="profile-exam-type"
                      value={examType}
                      onChange={event => setExamType(event.target.value)}
                    >
                      <option value="">Choose an examination</option>
                      <option value="JAMB / UTME">JAMB / UTME</option>
                      <option value="WAEC / SSCE">WAEC / SSCE</option>
                      <option value="NECO">NECO</option>
                      <option value="NABTEB">NABTEB</option>
                    </select>
                    <small>
                      You can update your examination details later if
                      your plans change.
                    </small>
                  </div>
                ) : (
                  <div className="profile-university-panel">
                    <div className="profile-university-symbol">U</div>
                    <div>
                      <strong>University learning selected</strong>
                      <p>
                        Your course and individual subjects can be
                        configured later from your student dashboard.
                        Your profile will be set up for the university
                        learning path.
                      </p>
                    </div>
                  </div>
                )}

                {message && (
                  <p className={`profile-message ${messageType}`} role="alert">
                    {message}
                  </p>
                )}

                <div className="profile-actions">
                  <button
                    type="button"
                    className="profile-back-button"
                    onClick={previousStep}
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="profile-primary-button"
                    onClick={nextStep}
                  >
                    Review profile <span>→</span>
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="profile-step" key="step-four">
                <div className="profile-review-intro">
                  <div className="profile-review-success-icon">✓</div>
                  <span className="profile-section-kicker">
                    ONE LAST CHECK
                  </span>
                  <h2>Your learning profile</h2>
                  <p>
                    Review your details below. You can go back and
                    make changes before saving.
                  </p>
                </div>

                <div className="profile-summary">
                  <div className="profile-summary-row">
                    <span>Full name</span>
                    <strong>{fullName.trim()}</strong>
                  </div>
                  <div className="profile-summary-row">
                    <span>Preferred name</span>
                    <strong>{nickname.trim()}</strong>
                  </div>
                  <div className="profile-summary-row">
                    <span>Learning path</span>
                    <strong>{learningPathLabel}</strong>
                  </div>
                  {learningRoute === 'olevel' && (
                    <div className="profile-summary-row">
                      <span>Examination</span>
                      <strong>{examType}</strong>
                    </div>
                  )}
                </div>

                <div className="profile-final-note">
                  <span>✦</span>
                  <p>
                    You're all set. Save your profile to continue to
                    your Overmaths student dashboard.
                  </p>
                </div>

                {message && (
                  <p
                    className={`profile-message ${messageType}`}
                    role={messageType === 'error' ? 'alert' : 'status'}
                  >
                    {message}
                  </p>
                )}

                <div className="profile-actions">
                  <button
                    type="button"
                    className="profile-back-button"
                    onClick={previousStep}
                    disabled={saving}
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="profile-primary-button"
                    onClick={saveProfile}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <span className="profile-button-spinner" />
                        Saving profile...
                      </>
                    ) : (
                      <>
                        Enter Overmaths <span>→</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="profile-security-note">
            <span>✓</span>
            Your profile details are securely saved to your account.
          </div>
        </section>
      </main>

      <footer className="profile-footer">
        <span>© {new Date().getFullYear()} Overmaths</span>
        <span>Learn. Practise. Grow.</span>
      </footer>
    </div>
  )
}

export default StudentProfile
