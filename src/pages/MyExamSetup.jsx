import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  GraduationCap,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Shuffle,
  Eye,
  Brain,
  ListChecks,
  X,
} from "lucide-react";
import "./MyExamSetup.css";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://overmaths.onrender.com"
).replace(/\/$/, "");

const SUBJECT_STYLES = [
  { icon: "∑", color: "purple" },
  { icon: "Aa", color: "blue" },
  { icon: "⚛", color: "cyan" },
  { icon: "⚗", color: "green" },
  { icon: "🧬", color: "pink" },
  { icon: "ƒ", color: "orange" },
  { icon: "₦", color: "green" },
  { icon: "§", color: "blue" },
  { icon: "🌍", color: "cyan" },
  { icon: "⌘", color: "purple" },
];

const DEFAULT_ENVIRONMENT = {
  shuffleQuestions: true,
  shuffleOptions: false,
  allowQuestionNavigation: true,
  allowReview: true,
  showTimer: true,
  showProgress: true,
  explanationsAfterSubmission: true,
};

const normalizeSubject = (value) =>
  String(value || "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

const makeSubject = (name) => ({
  subject: name,
  question_count: 20,
  difficulty: "mixed",
  topics: "",
});

const environmentOptions = [
  {
    key: "shuffleQuestions",
    title: "Shuffle questions",
    description: "Change the order of questions.",
    icon: Shuffle,
  },
  {
    key: "shuffleOptions",
    title: "Shuffle answer options",
    description: "Mix the multiple-choice options.",
    icon: ListChecks,
  },
  {
    key: "allowQuestionNavigation",
    title: "Free question navigation",
    description: "Move between questions freely.",
    icon: ArrowRight,
  },
  {
    key: "allowReview",
    title: "Review before submission",
    description: "Return to your answers before finishing.",
    icon: Eye,
  },
  {
    key: "showTimer",
    title: "Display examination timer",
    description: "Keep the remaining time visible.",
    icon: Clock3,
  },
  {
    key: "showProgress",
    title: "Display progress",
    description: "See your answered-question progress.",
    icon: Target,
  },
  {
    key: "explanationsAfterSubmission",
    title: "Show explanations after submission",
    description: "Learn from your answers after the exam.",
    icon: Brain,
  },
];

const durationOptions = [
  { value: "15", label: "15 min" },
  { value: "30", label: "30 min" },
  { value: "45", label: "45 min" },
  { value: "60", label: "1 hour" },
  { value: "90", label: "1 hr 30 min" },
  { value: "120", label: "2 hours" },
  { value: "150", label: "2 hr 30 min" },
  { value: "180", label: "3 hours" },
];

export default function MyExamSetup() {
  const navigate = useNavigate();

  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [targetScore, setTargetScore] = useState("70");
  const [durationMinutes, setDurationMinutes] = useState("60");

  const [subjects, setSubjects] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [subjectSearch, setSubjectSearch] = useState("");

  const [environment, setEnvironment] = useState(DEFAULT_ENVIRONMENT);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [subjectsError, setSubjectsError] = useState("");
  const [error, setError] = useState("");

  const loadSubjects = useCallback(async () => {
    try {
      setSubjectsError("");

      const response = await fetch(`${API_BASE}/api/practice/subjects`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load subjects.");
      }

      const receivedSubjects = Array.isArray(data.subjects)
        ? data.subjects
        : [];

      const uniqueSubjects = new Map();

      receivedSubjects.forEach((subject) => {
        if (typeof subject !== "string" || !subject.trim()) return;

        const cleanName = subject.trim().replace(/\s+/g, " ");
        const key = normalizeSubject(cleanName);

        if (!uniqueSubjects.has(key)) {
          uniqueSubjects.set(key, cleanName);
        }
      });

      setAvailableSubjects(
        [...uniqueSubjects.values()].sort((a, b) => a.localeCompare(b))
      );
    } catch (err) {
      console.error("MY EXAM SUBJECT ERROR:", err);
      setSubjectsError(err.message || "Unable to load subjects.");
    } finally {
      setSubjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubjects();

    const handleFocus = () => loadSubjects();

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadSubjects]);

  const totalQuestions = useMemo(
    () =>
      subjects.reduce(
        (total, subject) => total + Number(subject.question_count || 0),
        0
      ),
    [subjects]
  );

  const remainingQuestions = Math.max(0, 100 - totalQuestions);

  const filteredSubjects = useMemo(() => {
    const selectedNames = new Set(
      subjects.map((item) => normalizeSubject(item.subject))
    );

    return availableSubjects.filter((name) => {
      const notSelected = !selectedNames.has(normalizeSubject(name));
      const matchesSearch = normalizeSubject(name).includes(
        normalizeSubject(subjectSearch)
      );

      return notSelected && matchesSearch;
    });
  }, [availableSubjects, subjects, subjectSearch]);

  const updateSubject = (name, field, value) => {
    setSubjects((current) =>
      current.map((item) =>
        item.subject === name ? { ...item, [field]: value } : item
      )
    );
    setError("");
  };

  const addSubject = (name) => {
    const cleanName = String(name || "").trim();
    if (!cleanName) return;

    const available = availableSubjects.find(
      (item) => normalizeSubject(item) === normalizeSubject(cleanName)
    );

    if (!available) {
      setError(`${cleanName} is no longer available. Refresh your subject list.`);
      return;
    }

    if (
      subjects.some(
        (item) =>
          normalizeSubject(item.subject) === normalizeSubject(available)
      )
    ) {
      setError(`${available} has already been selected.`);
      return;
    }

    if (subjects.length >= 10) {
      setError("You can select a maximum of 10 subjects.");
      return;
    }

    setSubjects((current) => [...current, makeSubject(available)]);
    setSubjectSearch("");
    setError("");
  };

  const removeSubject = (name) => {
    setSubjects((current) =>
      current.filter((item) => item.subject !== name)
    );
    setError("");
  };

  const toggleEnvironment = (key) => {
    setEnvironment((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    if (!examTitle.trim()) {
      setError("Please give your examination a title.");
      return;
    }

    if (!subjects.length) {
      setError("Select at least one subject.");
      return;
    }

    if (
      subjects.some(
        (item) =>
          !Number.isInteger(Number(item.question_count)) ||
          Number(item.question_count) < 1
      )
    ) {
      setError("Every selected subject must have at least one question.");
      return;
    }

    if (totalQuestions > 100) {
      setError("Your total question allocation cannot exceed 100.");
      return;
    }

    const score = Number(targetScore);

    if (!Number.isInteger(score) || score < 1 || score > 100) {
      setError("Your target score must be between 1 and 100.");
      return;
    }

    const duration = Number(durationMinutes);

    if (!Number.isInteger(duration) || duration < 1 || duration > 180) {
      setError("Choose an examination duration between 1 and 180 minutes.");
      return;
    }

    const allocations = subjects.map((item) => ({
      subject: item.subject,
      question_count: Number(item.question_count),
      difficulty: item.difficulty,
      topics: item.topics
        .split(",")
        .map((topic) => topic.trim())
        .filter(Boolean),
    }));

    navigate("/premium-quiz", {
      state: {
        examPurpose: "my_exam",
        exam_purpose: "my_exam",
        examTitle: examTitle.trim(),
        exam_title: examTitle.trim(),
        examDate: examDate || null,
        exam_date: examDate || null,

        subjects: allocations.map((item) => item.subject),
        subject: allocations[0].subject,
        subjectAllocations: allocations,
        subject_allocations: allocations,

        questionCount: totalQuestions,
        question_count: totalQuestions,
        durationMinutes: duration,
        duration_minutes: duration,

        targetScore: score,
        target_score: score,

        difficulty: allocations.every(
          (item) => item.difficulty === allocations[0].difficulty
        )
          ? allocations[0].difficulty
          : "mixed",

        mode: "examination",
        isExamMode: true,

        examEnvironment: environment,
        exam_environment: environment,
      },
    });
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <main className="my-exam-setup">
      <div className="my-exam-setup__container">
        <button
          type="button"
          className="my-exam-setup__back"
          onClick={() => navigate("/premium")}
        >
          <ArrowLeft size={17} />
          <span>Back to My Exam</span>
        </button>

        <header className="my-exam-setup__header">
          <div className="my-exam-setup__eyebrow">
            <GraduationCap size={16} />
            MY EXAM
            <span className="my-exam-setup__premium-label">PREMIUM</span>
          </div>

          <h1>Create your examination.</h1>

          <p>
            Set your goal, choose your subjects and build an examination
            around the way you want to prepare.
          </p>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="my-exam-setup__workspace">
            <div className="my-exam-setup__main">
              {/* EXAM DETAILS */}
              <section
                className="my-exam-setup__panel"
                id="exam-details"
              >
                <div className="my-exam-setup__section-heading">
                  <div className="my-exam-setup__step">01</div>
                  <div>
                    <span className="my-exam-setup__section-label">
                      FIRST THINGS FIRST
                    </span>
                    <h2>Name your examination</h2>
                    <p>Give this exam a name and set your target.</p>
                  </div>
                </div>

                <div className="my-exam-setup__field">
                  <label htmlFor="exam-title">Examination title</label>
                  <input
                    id="exam-title"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="e.g. My WAEC Preparation Exam"
                    maxLength={100}
                    required
                  />
                </div>

                <div className="my-exam-setup__two-columns">
                  <div className="my-exam-setup__field">
                    <label htmlFor="exam-date">
                      <CalendarDays size={15} />
                      Exam date
                      <span className="my-exam-setup__optional">Optional</span>
                    </label>
                    <input
                      id="exam-date"
                      type="date"
                      min={today}
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                    />
                  </div>

                  <div className="my-exam-setup__field">
                    <label htmlFor="target-score">
                      <Target size={15} />
                      Target score
                    </label>
                    <div className="my-exam-setup__input-suffix">
                      <input
                        id="target-score"
                        type="number"
                        min="1"
                        max="100"
                        value={targetScore}
                        onChange={(e) => setTargetScore(e.target.value)}
                      />
                      <span>%</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* SUBJECTS */}
              <section
                className="my-exam-setup__panel"
                id="exam-subjects"
              >
                <div className="my-exam-setup__section-heading">
                  <div className="my-exam-setup__step">02</div>
                  <div>
                    <span className="my-exam-setup__section-label">
                      BUILD YOUR EXAM
                    </span>
                    <h2>Choose your subjects</h2>
                    <p>
                      Select up to 10 subjects. You can set the question
                      allocation for each one.
                    </p>
                  </div>
                  <span className="my-exam-setup__count">
                    {subjects.length}/10
                  </span>
                </div>

                <div className="my-exam-setup__subject-toolbar">
                  <div className="my-exam-setup__search">
                    <Search size={17} />
                    <input
                      value={subjectSearch}
                      onChange={(e) => setSubjectSearch(e.target.value)}
                      placeholder="Find a subject..."
                      aria-label="Search subjects"
                    />
                    {subjectSearch && (
                      <button
                        type="button"
                        onClick={() => setSubjectSearch("")}
                        aria-label="Clear subject search"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                  <span className="my-exam-setup__subject-availability">
                    {subjectsLoading
                      ? "Loading subjects..."
                      : `${filteredSubjects.length} available`}
                  </span>
                </div>

                {subjectsLoading ? (
                  <div className="my-exam-setup__empty-state">
                    <span className="my-exam-setup__loader" />
                    Loading subjects from the question bank...
                  </div>
                ) : subjectsError ? (
                  <div className="my-exam-setup__error" role="alert">
                    <span>{subjectsError}</span>
                    <button type="button" onClick={loadSubjects}>
                      Try again
                    </button>
                  </div>
                ) : filteredSubjects.length === 0 ? (
                  <div className="my-exam-setup__empty-state">
                    {availableSubjects.length === 0
                      ? "No active subjects are currently available."
                      : "No matching subjects found."}
                  </div>
                ) : (
                  <div className="my-exam-setup__subject-library">
                    {filteredSubjects.map((name) => {
                      const index = availableSubjects.indexOf(name);
                      const style =
                        SUBJECT_STYLES[index % SUBJECT_STYLES.length];

                      return (
                        <button
                          type="button"
                          key={name}
                          className={`my-exam-setup__subject-option ${style.color}`}
                          onClick={() => addSubject(name)}
                          disabled={subjects.length >= 10}
                        >
                          <span className="my-exam-setup__subject-symbol">
                            {style.icon}
                          </span>
                          <span className="my-exam-setup__subject-name">
                            {name}
                          </span>
                          <Plus size={16} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {subjects.length > 0 && (
                  <div className="my-exam-setup__selected">
                    <div className="my-exam-setup__selected-heading">
                      <div>
                        <h3>Selected subjects</h3>
                        <p>Set how each subject should appear in your exam.</p>
                      </div>
                      <span>{subjects.length} selected</span>
                    </div>

                    <div className="my-exam-setup__allocations">
                      {subjects.map((item, index) => (
                        <article
                          className="my-exam-setup__allocation"
                          key={item.subject}
                        >
                          <div className="my-exam-setup__allocation-top">
                            <div className="my-exam-setup__allocation-name">
                              <span className="my-exam-setup__allocation-index">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <strong>{item.subject}</strong>
                            </div>

                            <button
                              type="button"
                              className="my-exam-setup__remove"
                              onClick={() => removeSubject(item.subject)}
                              aria-label={`Remove ${item.subject}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="my-exam-setup__allocation-fields">
                            <div className="my-exam-setup__field">
                              <label>Questions</label>
                              <input
                                type="number"
                                min="1"
                                max="100"
                                value={item.question_count}
                                onChange={(e) =>
                                  updateSubject(
                                    item.subject,
                                    "question_count",
                                    e.target.value
                                  )
                                }
                              />
                            </div>

                            <div className="my-exam-setup__field">
                              <label>Difficulty</label>
                              <select
                                value={item.difficulty}
                                onChange={(e) =>
                                  updateSubject(
                                    item.subject,
                                    "difficulty",
                                    e.target.value
                                  )
                                }
                              >
                                <option value="mixed">Mixed difficulty</option>
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                              </select>
                            </div>
                          </div>

                          <div className="my-exam-setup__field">
                            <label>Focus topics <span>Optional</span></label>
                            <input
                              value={item.topics}
                              onChange={(e) =>
                                updateSubject(
                                  item.subject,
                                  "topics",
                                  e.target.value
                                )
                              }
                              placeholder="e.g. Algebra, Geometry, Statistics"
                            />
                            <small>
                              Separate topics with commas. Leave blank to
                              include all available topics.
                            </small>
                          </div>
                        </article>
                      ))}
                    </div>

                    <div className="my-exam-setup__allocation-total">
                      <span>Total allocated questions</span>
                      <strong className={totalQuestions > 100 ? "is-over" : ""}>
                        {totalQuestions} / 100
                      </strong>
                    </div>
                  </div>
                )}
              </section>

              {/* DURATION */}
              <section className="my-exam-setup__panel">
                <div className="my-exam-setup__section-heading">
                  <div className="my-exam-setup__step">03</div>
                  <div>
                    <span className="my-exam-setup__section-label">
                      PLAN YOUR TIME
                    </span>
                    <h2>Set your examination duration</h2>
                    <p>Choose the time available to complete your exam.</p>
                  </div>
                </div>

                <div className="my-exam-setup__duration-grid">
                  {durationOptions.map((option) => (
                    <button
                      type="button"
                      key={option.value}
                      className={`my-exam-setup__duration-option ${
                        durationMinutes === option.value ? "is-active" : ""
                      }`}
                      onClick={() => setDurationMinutes(option.value)}
                    >
                      {durationMinutes === option.value && (
                        <Check size={14} />
                      )}
                      {option.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* ENVIRONMENT */}
              <section className="my-exam-setup__panel">
                <div className="my-exam-setup__section-heading">
                  <div className="my-exam-setup__step">04</div>
                  <div>
                    <span className="my-exam-setup__section-label">
                      YOUR PREFERENCES
                    </span>
                    <h2>Customise your exam</h2>
                    <p>
                      Choose which tools and features are available during
                      your examination.
                    </p>
                  </div>
                </div>

                <div className="my-exam-setup__environment">
                  {environmentOptions.map((option) => {
                    const Icon = option.icon;
                    const enabled = environment[option.key];

                    return (
                      <div
                        className="my-exam-setup__environment-item"
                        key={option.key}
                      >
                        <div className="my-exam-setup__environment-icon">
                          <Icon size={18} />
                        </div>

                        <div className="my-exam-setup__environment-copy">
                          <strong>{option.title}</strong>
                          <p>{option.description}</p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={option.title}
                          className={`my-exam-setup__switch ${
                            enabled ? "is-on" : ""
                          }`}
                          onClick={() => toggleEnvironment(option.key)}
                        >
                          <span />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {error && (
                <div className="my-exam-setup__error" role="alert">
                  {error}
                </div>
              )}

              <button className="my-exam-setup__start" type="submit">
                <span>Create my examination</span>
                <ArrowRight size={19} />
              </button>
              <p className="my-exam-setup__submit-note">
                You can review your exam configuration before starting.
              </p>
            </div>

            {/* EXAM SUMMARY */}
            <aside className="my-exam-setup__sidebar">
              <div className="my-exam-setup__summary">
                <div className="my-exam-setup__summary-top">
                  <span>EXAM SUMMARY</span>
                  <Target size={18} />
                </div>

                <h3>Your plan, at a glance.</h3>
                <p className="my-exam-setup__summary-description">
                  Your examination updates as you make changes.
                </p>

                <div className="my-exam-setup__summary-total">
                  <div>
                    <span>Questions allocated</span>
                    <strong>
                      {totalQuestions}
                      <small> / 100</small>
                    </strong>
                  </div>
                  <div className="my-exam-setup__summary-progress">
                    <span
                      style={{
                        width: `${Math.min(totalQuestions, 100)}%`,
                      }}
                    />
                  </div>
                  <small>
                    {remainingQuestions} question
                    {remainingQuestions === 1 ? "" : "s"} remaining
                  </small>
                </div>

                <div className="my-exam-setup__summary-stats">
                  <div>
                    <BookOpen size={16} />
                    <span>Subjects</span>
                    <strong>{subjects.length}</strong>
                  </div>
                  <div>
                    <Clock3 size={16} />
                    <span>Duration</span>
                    <strong>{durationMinutes} min</strong>
                  </div>
                  <div>
                    <Trophy size={16} />
                    <span>Target</span>
                    <strong>{targetScore || 0}%</strong>
                  </div>
                </div>

                <div className="my-exam-setup__summary-divider" />

                <div className="my-exam-setup__summary-subjects">
                  <h4>Question allocation</h4>

                  {subjects.length === 0 ? (
                    <p>Your selected subjects will appear here.</p>
                  ) : (
                    subjects.map((item) => (
                      <div key={item.subject}>
                        <span>{item.subject}</span>
                        <strong>{item.question_count || 0}</strong>
                      </div>
                    ))
                  )}
                </div>

                <div className="my-exam-setup__summary-foot">
                  <Check size={16} />
                  <span>Your choices are applied when you create the exam.</span>
                </div>
              </div>

              <div className="my-exam-setup__tip">
                <div className="my-exam-setup__tip-icon">
                  <Sparkles size={17} />
                </div>
                <div>
                  <strong>A useful reminder</strong>
                  <p>
                    Set a realistic target and allow enough time for every
                    subject. A well-planned exam helps you focus.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </form>

        <footer className="my-exam-setup__footer">
          <span>OVERMATHS</span>
          <i />
          YOUR LEARNING JOURNEY
        </footer>
      </div>
    </main>
  );
}