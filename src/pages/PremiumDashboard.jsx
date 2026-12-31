
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Target,
  BookOpen,
  Clock3,
  PencilLine,
  Flame,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  GraduationCap,
  Sparkles,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  ChartNoAxesCombined,
  CalendarDays,
  ArrowLeft,
  BarChart3,
  Layers3,
  ListChecks,
  Activity,
} from 'lucide-react';

import './PremiumDashboard.css';
import { supabase } from '../supabaseClient';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');


// ============================================================
// API
// ============================================================

async function apiRequest(path, token) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      body?.error ||
      body?.message ||
      `Request failed (${response.status})`
    );
  }

  return body;
}


// ============================================================
// HELPER FUNCTIONS
// ============================================================

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';

  return 'Good evening';
}


function getDisplayName(profile) {
  const name =
    profile?.nickname ||
    profile?.full_name ||
    profile?.profile?.full_name ||
    profile?.name ||
    profile?.email?.split('@')[0];

  return name
    ? String(name).trim().split(/\s+/)[0]
    : 'Student';
}


function formatNumber(value, fallback = '—') {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number.toLocaleString()
    : fallback;
}


function formatPercent(value) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const number = Number(value);

  if (!Number.isFinite(number)) return '—';

  return `${Math.round(Math.max(0, Math.min(100, number)))}%`;
}


function formatDate(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}


function getAccuracy(overview) {
  return (
    overview?.accuracy ??
    overview?.overall_accuracy ??
    overview?.average_accuracy ??
    null
  );
}


function getAttempts(overview) {
  return (
    overview?.attempts ??
    overview?.total_attempts ??
    overview?.exams_taken ??
    overview?.total_exams ??
    0
  );
}


function getQuestionsAnswered(overview) {
  return (
    overview?.questions_answered ??
    overview?.total_questions_answered ??
    overview?.answered_questions ??
    0
  );
}


function getStreak(overview, summary) {
  return (
    overview?.study_streak ??
    overview?.streak ??
    overview?.current_streak ??
    summary?.study_streak ??
    summary?.streak ??
    0
  );
}


function normalizeHistory(history) {
  if (!Array.isArray(history)) return [];

  return history
    .map((item, index) => {
      const rawScore =
        item?.accuracy ??
        item?.score_percentage ??
        item?.percentage ??
        item?.score;

      const score =
        rawScore === null || rawScore === undefined || rawScore === ''
          ? null
          : Number(rawScore);

      return {
        id: item?.id ?? `${item?.date ?? item?.created_at ?? 'attempt'}-${index}`,
        label:
          item?.label ||
          item?.date_label ||
          item?.date ||
          item?.created_at ||
          `Test ${index + 1}`,
        score:
          score !== null && Number.isFinite(score)
            ? Math.max(0, Math.min(100, score))
            : null,
      };
    })
    .filter((item) => item.score !== null)
    .slice(-7);
}


function normalizeSubjects(subjects) {
  if (!Array.isArray(subjects)) return [];

  return subjects
    .map((subject, index) => {
      const rawAccuracy =
        subject?.accuracy ??
        subject?.accuracy_percentage ??
        subject?.percentage;

      const accuracy =
        rawAccuracy === null || rawAccuracy === undefined || rawAccuracy === ''
          ? null
          : Number(rawAccuracy);

      return {
        id:
          subject?.id ??
          `${subject?.subject ?? subject?.name ?? 'subject'}-${index}`,
        name:
          subject?.subject ??
          subject?.name ??
          subject?.subject_name ??
          'Subject',
        accuracy:
          accuracy !== null && Number.isFinite(accuracy)
            ? Math.max(0, Math.min(100, accuracy))
            : null,
        answered:
          subject?.questions_answered ??
          subject?.answered ??
          null,
      };
    })
    .sort((a, b) => {
      if (a.accuracy === null) return 1;
      if (b.accuracy === null) return -1;

      return a.accuracy - b.accuracy;
    });
}


function normalizeActivities(activities) {
  if (!Array.isArray(activities)) return [];

  return activities.slice(0, 5).map((activity, index) => {
    const subject =
      typeof activity?.subject === 'string'
        ? activity.subject.trim()
        : '';

    const topic =
      typeof activity?.topic === 'string'
        ? activity.topic.trim()
        : '';

    const mode =
      typeof activity?.mode === 'string'
        ? activity.mode.trim()
        : '';

    const rawScore = activity?.score;
    const score = Number(rawScore);

    const hasScore =
      rawScore !== null &&
      rawScore !== undefined &&
      rawScore !== '' &&
      Number.isFinite(score);

    const title = subject || topic || mode || 'Quiz attempt';

    const detailParts = [];

    if (topic && subject && topic !== subject) {
      detailParts.push(topic);
    }

    if (hasScore) {
      detailParts.push(`${Math.round(score)}% score`);
    }

    if (mode) {
      detailParts.push(mode);
    }

    return {
      id: activity?.id ?? `activity-${index}`,
      title,
      detail: detailParts.join(' · ') || 'Completed quiz attempt',
      date: activity?.created_at ?? '',
      score: hasScore
        ? Math.round(Math.max(0, Math.min(100, score)))
        : null,
    };
  });
}


function getWeaknesses(summary) {
  const values =
    summary?.weaknesses ??
    summary?.weak_areas ??
    summary?.areas_to_improve ??
    [];

  if (!Array.isArray(values)) return [];

  return values.slice(0, 3).map((item, index) => ({
    id:
      item?.id ??
      `${item?.topic ?? item?.subject ?? 'weakness'}-${index}`,
    name:
      typeof item === 'string'
        ? item
        : item?.topic ??
          item?.subject ??
          item?.name ??
          'Revision topic',
    accuracy:
      typeof item === 'object' && item !== null
        ? item?.accuracy ?? item?.accuracy_percentage ?? null
        : null,
  }));
}


// ============================================================
// REUSABLE DASHBOARD COMPONENTS
// ============================================================

function StatCard({ icon: Icon, label, value, helper }) {
  return (
    <article className="premium-stat-card">
      <div className="premium-stat-top">
        <span className="stat-icon">
          <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
        </span>
      </div>

      <p className="premium-stat-label">{label}</p>
      <h3 className="premium-stat-value">{value}</h3>
      <p className="premium-stat-helper">{helper}</p>
    </article>
  );
}


function PanelHeading({ eyebrow, title, action, onAction }) {
  return (
    <div className="premium-panel-heading">
      <div>
        {eyebrow && <p className="premium-eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>

      {action && (
        <button
          className="premium-text-button"
          type="button"
          onClick={onAction}
        >
          {action}
          <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}


// ============================================================
// PREMIUM DASHBOARD
// ============================================================

function PremiumDashboard() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [primaryExam, setPrimaryExam] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState(null);


  // ----------------------------------------------------------
  // LOAD DASHBOARD DATA
  // ----------------------------------------------------------

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session?.access_token || !session?.user) {
        throw new Error(
          'Your session could not be found. Please sign in again.'
        );
      }

      // Load the student's primary examination.
      const {
        data: exam,
        error: examError,
      } = await supabase
        .from('student_exam_dates')
        .select('id, exam_name, exam_date, is_primary')
        .eq('auth_user_id', session.user.id)
        .eq('is_primary', true)
        .maybeSingle();

      if (examError) {
        console.error('Error loading primary exam:', examError);
        setPrimaryExam(null);
      } else {
        setPrimaryExam(exam);
      }

      const token = session.access_token;

      // Load the student's profile.
      const meResponse = await apiRequest('/api/auth/me', token);

      const currentProfile =
        meResponse?.user ??
        meResponse?.profile ??
        meResponse?.data?.user ??
        meResponse?.data ??
        meResponse;

      setProfile(currentProfile);

      // Load dashboard statistics and activity.
      const dashboardResponse = await apiRequest(
        '/api/dashboard/summary',
        token
      );

      const dashboardData =
        dashboardResponse?.data ??
        dashboardResponse?.summary ??
        dashboardResponse;

      setSummary(dashboardData);
    } catch (requestError) {
      console.error('Dashboard loading error:', requestError);

      setError(
        requestError?.message ||
        'We could not load your dashboard. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);


  // ----------------------------------------------------------
  // PREPARE DASHBOARD DATA
  // ----------------------------------------------------------

  const overview = summary?.overview ?? summary?.stats ?? {};

  const history = useMemo(() => {
    return normalizeHistory(
      summary?.performance_history ??
      summary?.performance?.history ??
      summary?.trend ??
      []
    );
  }, [summary]);


  const subjects = useMemo(() => {
    return normalizeSubjects(
      summary?.subject_accuracy ??
      summary?.subjects ??
      summary?.subject_performance ??
      []
    );
  }, [summary]);


  const activities = useMemo(() => {
    return normalizeActivities(
      summary?.recent_activity ??
      summary?.recent_activities ??
      summary?.activities ??
      []
    );
  }, [summary]);


  const weaknesses = useMemo(() => {
    return getWeaknesses(summary);
  }, [summary]);


  const name = getDisplayName(profile);
  const accuracy = getAccuracy(overview);
  const attempts = getAttempts(overview);
  const questionsAnswered = getQuestionsAnswered(overview);
  const streak = getStreak(overview, summary);


  const encouragementValue =
    summary?.encouragement ?? summary?.message;

  const encouragement =
    typeof encouragementValue === 'string'
      ? encouragementValue
      : typeof encouragementValue?.message === 'string'
        ? encouragementValue.message
        : 'Every question you practise is a step towards exam confidence.';


  const examName =
    primaryExam?.exam_name ||
    profile?.exam_type ||
    profile?.exam_name ||
    profile?.learning_route ||
    'Your exam journey';


  const readinessValue =
    overview?.exam_readiness ??
    overview?.readiness ??
    overview?.readiness_percentage ??
    summary?.exam_readiness ??
    summary?.readiness ??
    null;

  const readiness =
    readinessValue === null || readinessValue === ''
      ? null
      : Number(readinessValue);


  const examDate =
    primaryExam?.exam_date ||
    profile?.exam_date ||
    profile?.target_exam_date ||
    profile?.exam?.exam_date ||
    null;


  const daysRemaining = examDate
    ? Math.ceil(
        (new Date(examDate).getTime() - Date.now()) /
        (1000 * 60 * 60 * 24)
      )
    : null;


  // ----------------------------------------------------------
  // NAVIGATION
  // ----------------------------------------------------------

  const handleSetExamDate = () => {
    navigate('/exam-dates');
  };


  // ----------------------------------------------------------
  // LOADING STATE
  // ----------------------------------------------------------

  if (loading) {
    return (
      <main className="premium-dashboard-content">
        <div className="premium-state-card">
          <span className="premium-loading-icon">
            <RefreshCw size={23} strokeWidth={1.8} />
          </span>

          <h2>Preparing your dashboard</h2>
          <p>Loading your latest learning progress...</p>
        </div>
      </main>
    );
  }


  // ----------------------------------------------------------
  // ERROR STATE
  // ----------------------------------------------------------

  if (error) {
    return (
      <main className="premium-dashboard-content">
        <div className="premium-state-card">
          <span className="premium-error-icon">
            <AlertCircle size={24} strokeWidth={1.8} />
          </span>

          <h2>We couldn't load your dashboard</h2>
          <p>{error}</p>

          <div className="premium-state-actions">
            <button
              className="premium-primary-button"
              type="button"
              onClick={loadDashboard}
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }


  // ----------------------------------------------------------
  // MAIN DASHBOARD AND INFORMATION VIEWS
  // ----------------------------------------------------------

  const dashboardSections = [
    {
      id: 'exam',
      title: 'Exam goal',
      description: 'Your examination and countdown',
      icon: GraduationCap,
      value: daysRemaining === null
        ? 'Not set'
        : daysRemaining < 0
          ? 'Passed'
          : `${daysRemaining} days`,
      color: 'violet',
    },
    {
      id: 'progress',
      title: 'Learning progress',
      description: 'Questions, attempts and accuracy',
      icon: Activity,
      value: `${formatNumber(questionsAnswered, '0')} answered`,
      color: 'blue',
    },
    {
      id: 'readiness',
      title: 'Exam readiness',
      description: 'Your current preparation level',
      icon: Target,
      value: readiness !== null && Number.isFinite(readiness)
        ? formatPercent(readiness)
        : 'Not available',
      color: 'green',
    },
    {
      id: 'subjects',
      title: 'Subject performance',
      description: 'Explore your subject results',
      icon: Layers3,
      value: `${subjects.length} subjects`,
      color: 'orange',
    },
    {
      id: 'weaknesses',
      title: 'Areas to improve',
      description: 'Topics that need more attention',
      icon: ListChecks,
      value: `${weaknesses.length} focus areas`,
      color: 'pink',
    },
    {
      id: 'history',
      title: 'Performance history',
      description: 'Review your recent progress',
      icon: BarChart3,
      value: `${history.length} records`,
      color: 'cyan',
    },
    {
      id: 'activity',
      title: 'Recent activity',
      description: 'Your latest learning sessions',
      icon: Clock3,
      value: `${activities.length} activities`,
      color: 'indigo',
    },
    {
      id: 'streak',
      title: 'Practice consistency',
      description: 'Your current learning streak',
      icon: Flame,
      value: `${formatNumber(streak, '0')} days`,
      color: 'amber',
    },
  ];

  const selectedSection = dashboardSections.find(
    (section) => section.id === activeSection
  );
  const SelectedSectionIcon = selectedSection?.icon;

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'exam':
        return (
          <div className="pd-detail-card">
            <div className="pd-detail-icon"><GraduationCap size={30} /></div>
            <p className="pd-detail-label">YOUR CURRENT EXAM</p>
            <h2>{examName}</h2>
            <div className="pd-detail-metrics">
              <div><span>Examination date</span><strong>{examDate ? formatDate(examDate) : 'Not set'}</strong></div>
              <div><span>Time remaining</span><strong>{daysRemaining === null ? '—' : daysRemaining < 0 ? 'Exam date passed' : `${daysRemaining} days`}</strong></div>
            </div>
            <button type="button" className="pd-action-button" onClick={handleSetExamDate}>
              {examDate ? 'Update examination date' : 'Set examination date'} <ArrowRight size={17} />
            </button>
          </div>
        );

      case 'progress':
        return (
          <div className="pd-detail-card">
            <p className="pd-detail-label">YOUR LEARNING STATISTICS</p>
            <div className="pd-detail-metrics">
              <div><span>Questions answered</span><strong>{formatNumber(questionsAnswered, '0')}</strong></div>
              <div><span>Exam attempts</span><strong>{formatNumber(attempts, '0')}</strong></div>
              <div><span>Overall accuracy</span><strong>{formatPercent(accuracy)}</strong></div>
              <div><span>Practice streak</span><strong>{formatNumber(streak, '0')} days</strong></div>
            </div>
          </div>
        );

      case 'readiness':
        return (
          <div className="pd-detail-card">
            <p className="pd-detail-label">EXAM PREPARATION</p>
            <div className="pd-readiness-number">
              {readiness !== null && Number.isFinite(readiness) ? formatPercent(readiness) : '—'}
            </div>
            <p className="pd-detail-description">Your readiness figure is based on the progress data currently returned by your dashboard.</p>
            <button type="button" className="pd-action-button" onClick={() => navigate('/performance-readiness')}>
              View performance and readiness <ArrowRight size={17} />
            </button>
          </div>
        );

      case 'subjects':
        return (
          <div className="pd-detail-card">
            <p className="pd-detail-label">SUBJECT BREAKDOWN</p>
            {subjects.length ? (
              <div className="pd-detail-list">
                {subjects.map((subject) => (
                  <div className="pd-subject-item" key={subject.id}>
                    <div className="pd-list-heading"><strong>{subject.name}</strong><span>{formatPercent(subject.accuracy)}</span></div>
                    <div className="pd-progress-track"><span style={{ width: `${subject.accuracy ?? 0}%` }} /></div>
                  </div>
                ))}
              </div>
            ) : <p className="pd-detail-description">Subject performance will appear here when results are recorded.</p>}
          </div>
        );

      case 'weaknesses':
        return (
          <div className="pd-detail-card">
            <p className="pd-detail-label">YOUR FOCUS AREAS</p>
            {weaknesses.length ? (
              <div className="pd-detail-list">
                {weaknesses.map((item) => (
                  <div className="pd-simple-row" key={item.id}>
                    <Target size={19} />
                    <div><strong>{item.name}</strong><span>{item.accuracy === null ? 'Focus topic' : `${formatPercent(item.accuracy)} accuracy`}</span></div>
                  </div>
                ))}
              </div>
            ) : <p className="pd-detail-description">No specific weak areas have been returned yet. Continue practising to build your learning record.</p>}
            <button type="button" className="pd-action-button" onClick={() => navigate('/practice-mastery')}>
              Open Practice &amp; Mastery <ArrowRight size={17} />
            </button>
            <p className="pd-detail-description">{encouragement}</p>
          </div>
        );

      case 'history':
        return (
          <div className="pd-detail-card">
            <p className="pd-detail-label">RECENT PERFORMANCE RECORDS</p>
            {history.length ? (
              <div className="pd-detail-list">
                {history.map((item) => (
                  <div className="pd-simple-row" key={item.id}>
                    <BarChart3 size={19} />
                    <div><strong>{formatDate(item.label) || item.label}</strong><span>{Math.round(item.score)}% score</span></div>
                  </div>
                ))}
              </div>
            ) : <p className="pd-detail-description">Your performance history will appear after you complete practice sessions.</p>}
          </div>
        );

      case 'activity':
        return (
          <div className="pd-detail-card">
            <p className="pd-detail-label">LATEST LEARNING ACTIVITIES</p>
            {activities.length ? (
              <div className="pd-detail-list">
                {activities.map((activity) => (
                  <div className="pd-simple-row" key={activity.id}>
                    <CheckCircle2 size={19} />
                    <div><strong>{activity.title}</strong><span>{activity.detail}</span>{activity.date && <span>{formatDate(activity.date)}</span>}</div>
                    {activity.score !== null && <strong>{formatPercent(activity.score)}</strong>}
                  </div>
                ))}
              </div>
            ) : <p className="pd-detail-description">Your recent practice sessions will appear here.</p>}
          </div>
        );

      case 'streak':
        return (
          <div className="pd-detail-card">
            <div className="pd-detail-icon"><Flame size={30} /></div>
            <p className="pd-detail-label">YOUR PRACTICE CONSISTENCY</p>
            <div className="pd-readiness-number">{formatNumber(streak, '0')}<span> days</span></div>
            <p className="pd-detail-description">Keep practising consistently to build your learning habit.</p>
            <button type="button" className="pd-action-button" onClick={() => navigate('/daily-mission')}>
              View today's mission <ArrowRight size={17} />
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <main className="premium-dashboard-content">
      {!activeSection ? (
        <>
          <section className="pd-welcome">
            <div>
              <p className="pd-eyebrow"><Sparkles size={15} /> YOUR LEARNING SPACE</p>
              <h1>{getGreeting()}, {name}.</h1>
              <p>Welcome back. What would you like to explore today?</p>
            </div>
            <button type="button" className="pd-date-button" onClick={handleSetExamDate}>
              <CalendarDays size={18} />
              {daysRemaining === null ? 'Set exam date' : daysRemaining < 0 ? 'Update exam date' : `${daysRemaining} days to exam`}
              <ChevronRight size={16} />
            </button>
          </section>

          <section className="pd-goal-strip">
            <span className="pd-goal-icon"><GraduationCap size={23} /></span>
            <div>
              <span>YOUR CURRENT EXAM GOAL</span>
              <strong>{examName}</strong>
              <small>{examDate ? `Exam date: ${formatDate(examDate)}` : 'Add your examination date to personalise your countdown.'}</small>
            </div>
            <button type="button" onClick={handleSetExamDate}>Edit goal <ArrowRight size={16} /></button>
          </section>

          <section className="pd-section-heading">
            <div><h2>Your learning overview</h2><p>Select a category to explore its information.</p></div>
            <button type="button" onClick={loadDashboard} aria-label="Refresh dashboard data" title="Refresh data" className="pd-refresh-button"><RefreshCw size={17} /></button>
          </section>

          <section className="pd-tile-grid" aria-label="Learning information categories">
            {dashboardSections.map((section) => {
              const Icon = section.icon;
              return (
                <button type="button" className="pd-info-tile" key={section.id} onClick={() => setActiveSection(section.id)}>
                  <span className={`pd-tile-icon ${section.color}`}><Icon size={22} strokeWidth={1.8} /></span>
                  <span className="pd-tile-copy"><strong>{section.title}</strong><small>{section.description}</small><b>{section.value}</b></span>
                  <ChevronRight className="pd-tile-arrow" size={19} />
                </button>
              );
            })}
          </section>

          <section className="pd-bottom-actions">
            <div><span className="pd-bottom-icon"><BookOpen size={21} /></span><div><strong>Ready to keep learning?</strong><p>Continue with a focused practice session.</p></div></div>
            <button type="button" className="pd-action-button" onClick={() => navigate('/premium-quiz-setup')}>Start practising <ArrowRight size={17} /></button>
          </section>

          <footer className="pd-footer"><span>Overmaths Premium</span><span>Built for better learning</span></footer>
        </>
      ) : (
        <section className="pd-fullscreen-section">
          <header className="pd-detail-header">
            <button type="button" className="pd-back-button" onClick={() => setActiveSection(null)}><ArrowLeft size={18} /> Back to dashboard</button>
            <span>OVERMATHS / COMMAND CENTER</span>
          </header>
          <div className="pd-detail-title">
            <span className="pd-detail-title-icon">{SelectedSectionIcon && <SelectedSectionIcon size={25} />}</span>
            <div><p>YOUR LEARNING INFORMATION</p><h1>{selectedSection?.title}</h1><span>{selectedSection?.description}</span></div>
          </div>
          {renderSectionContent()}
        </section>
      )}
    </main>
  );
}

export default PremiumDashboard;
