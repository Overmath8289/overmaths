
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getMissedQuestions,
  getOriginalQuestion,
  updateMissedQuestionStatus,
  clearMissedQuestions,
} from "./missedQuestionsService";

import AITutor from "./tutor/AITutor";
import MathText from "../components/MathText";

import "./MissedQuestions.css";

const LETTERS = ["A", "B", "C", "D", "E"];
const RETRY_BATCH_OPTIONS = [10, 20, 30, 50, 100];

function getAnswerLetter(answer) {
  const value = String(answer || "").trim().toUpperCase();
  const match = value.match(/\b([A-E])\b/);

  return match ? match[1] : value;
}

function getOptionText(question, answer) {
  const letter = getAnswerLetter(answer);

  if (!LETTERS.includes(letter)) {
    return answer || "Not recorded";
  }

  const option = question?.[`option_${letter.toLowerCase()}`];

  return option ? `${letter}. ${option}` : letter;
}

function shuffleArray(items) {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

export default function MissedQuestions() {
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(null);

  const [expandedQuestion, setExpandedQuestion] = useState(null);
  const [originalQuestions, setOriginalQuestions] = useState({});
  const [questionLoading, setQuestionLoading] = useState({});
  const [questionErrors, setQuestionErrors] = useState({});

  const [selectedQuestion, setSelectedQuestion] = useState(null);

  const [showClearConfirmation, setShowClearConfirmation] =
    useState(false);

  const [clearing, setClearing] = useState(false);
  const [clearMessage, setClearMessage] = useState("");

  const [retrySubject, setRetrySubject] = useState("All Subjects");
  const [retryBatchSize, setRetryBatchSize] = useState("10");
  const [startingRetry, setStartingRetry] = useState(false);

  async function loadQuestions() {
    try {
      setLoading(true);
      setError("");

      const data = await getMissedQuestions();
      setQuestions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Missed questions loading error:", err);

      setError(
        "We couldn't load your missed questions. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuestions();
  }, []);

  async function retryOriginalQuestion(question) {
    try {
      setQuestionLoading((previous) => ({
        ...previous,
        [question.id]: true,
      }));

      setQuestionErrors((previous) => ({
        ...previous,
        [question.id]: "",
      }));

      const original = await getOriginalQuestion(
        question.question_id
      );

      setOriginalQuestions((previous) => ({
        ...previous,
        [question.id]: original,
      }));
    } catch (err) {
      setQuestionErrors((previous) => ({
        ...previous,
        [question.id]:
          err.message || "Unable to load the original question.",
      }));
    } finally {
      setQuestionLoading((previous) => ({
        ...previous,
        [question.id]: false,
      }));
    }
  }

  async function toggleQuestion(question) {
    if (expandedQuestion === question.id) {
      setExpandedQuestion(null);
      return;
    }

    setExpandedQuestion(question.id);

    if (originalQuestions[question.id]) {
      return;
    }

    await retryOriginalQuestion(question);
  }

  async function changeStatus(id, status) {
    try {
      setUpdating(id);
      setError("");

      const updated = await updateMissedQuestionStatus(id, status);

      setQuestions((previous) =>
        previous.map((question) =>
          question.id === id ? updated : question
        )
      );
    } catch (err) {
      console.error("Status update error:", err);

      setError(
        "We couldn't update this question. Please try again."
      );
    } finally {
      setUpdating(null);
    }
  }

  async function handleClearAndRestart() {
    try {
      setClearing(true);
      setError("");
      setClearMessage("");

      const cleared = await clearMissedQuestions();
      const clearedIds = new Set(
        cleared.map((item) => String(item.id))
      );

      setQuestions((previous) =>
        previous.filter(
          (question) => !clearedIds.has(String(question.id))
        )
      );

      setExpandedQuestion(null);
      setOriginalQuestions({});
      setQuestionErrors({});
      setQuestionLoading({});
      setShowClearConfirmation(false);

      setClearMessage(
        "Your review list has been cleared. You can start fresh!"
      );
    } catch (err) {
      console.error("Clear missed questions error:", err);

      setError(
        "We couldn't clear your review list. Please try again."
      );
    } finally {
      setClearing(false);
    }
  }

  const activeQuestions = questions.filter(
    (question) => question.status !== "cleared"
  );

  const subjectOptions = [
    "All Subjects",
    ...new Set(
      activeQuestions
        .map((question) => question.subject)
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b))
    ),
  ];

  const retryCandidates = activeQuestions.filter((question) => {
    if (retrySubject === "All Subjects") {
      return true;
    }

    return question.subject === retrySubject;
  });

  const pendingCount = activeQuestions.filter(
    (question) => question.status === "pending"
  ).length;

  const learningCount = activeQuestions.filter(
    (question) => question.status === "learning"
  ).length;

  const masteredCount = activeQuestions.filter(
    (question) => question.status === "mastered"
  ).length;

  function handleRetryQuestions() {
    if (startingRetry) return;

    const batchSize = Math.min(
      Number(retryBatchSize) || 10,
      100
    );

    const eligibleQuestions = retryCandidates.filter(
      (question) => {
        const questionId = Number(question.question_id);

        return (
          Number.isInteger(questionId) &&
          questionId > 0
        );
      }
    );

    if (!eligibleQuestions.length) {
      setError(
        "There are no valid missed questions available for this selection."
      );
      return;
    }

    const selectedQuestions = shuffleArray(
      eligibleQuestions
    ).slice(0, batchSize);

    const retryQuestionIds = [
      ...new Set(
        selectedQuestions.map((question) =>
          Number(question.question_id)
        )
      ),
    ];

    if (!retryQuestionIds.length) {
      setError("No questions could be selected for retry.");
      return;
    }

    setStartingRetry(true);
    setError("");

    const timePerQuestion = 45;

    const durationMinutes = Math.min(
      180,
      Math.max(
        10,
        Math.ceil(
          (retryQuestionIds.length * timePerQuestion) / 60
        ) + 5
      )
    );

    navigate("/premium-quiz", {
      state: {
        retryQuestionIds,

        examPurpose: "practice",
        exam_purpose: "practice",

        subject: "Missed Questions",
        courseId: null,
        course_id: null,

        topic: "mixed",
        questionCount: retryQuestionIds.length,
        question_count: retryQuestionIds.length,

        mode: "Practice Mode",
        durationMinutes,
        duration_minutes: durationMinutes,
        timePerQuestion,
        time_per_question: timePerQuestion,

        learningRoute: "secondary",
      },
    });
  }

  if (loading) {
    return (
      <main className="mq-page">
        <div className="mq-loading">
          <div className="mq-spinner" />
          <h2>Preparing your study space</h2>
          <p>Loading your missed questions...</p>
        </div>
      </main>
    );
  }

  if (selectedQuestion) {
    return (
      <AITutor
        missedQuestion={selectedQuestion}
        onBack={() => setSelectedQuestion(null)}
      />
    );
  }

  return (
    <main className="mq-page">
      <header className="mq-header">
        <span className="mq-eyebrow">AI STUDY COACH</span>

        <h1>My Missed Questions</h1>

        <p>
          Every mistake is an opportunity to learn.
          Review your answers, understand your mistakes
          and improve your performance.
        </p>
      </header>

      <section className="mq-stats">
        <div className="mq-stat-card">
          <span>Total Missed</span>
          <strong>{activeQuestions.length}</strong>
        </div>

        <div className="mq-stat-card">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="mq-stat-card">
          <span>Learning</span>
          <strong>{learningCount}</strong>
        </div>

        <div className="mq-stat-card">
          <span>Mastered</span>
          <strong>{masteredCount}</strong>
        </div>
      </section>

      {error && (
        <div className="mq-error">
          <span>{error}</span>

          <button type="button" onClick={loadQuestions}>
            Retry
          </button>
        </div>
      )}

      {clearMessage && (
        <div className="mq-success">
          {clearMessage}
        </div>
      )}

      {activeQuestions.length > 0 && (
        <section className="mq-restart-section">
          <div>
            <h2>Retry your missed questions</h2>

            <p>
              You have {activeQuestions.length} questions to review.
              Choose a subject and a manageable batch. You don't
              have to complete everything at once.
            </p>

            <div className="mq-retry-controls">
              <label>
                Subject

                <select
                  value={retrySubject}
                  onChange={(event) =>
                    setRetrySubject(event.target.value)
                  }
                  disabled={startingRetry}
                >
                  {subjectOptions.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Questions per retry

                <select
                  value={retryBatchSize}
                  onChange={(event) =>
                    setRetryBatchSize(event.target.value)
                  }
                  disabled={startingRetry}
                >
                  {RETRY_BATCH_OPTIONS.map((count) => (
                    <option key={count} value={count}>
                      {count} questions
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <p className="mq-retry-available">
              {retryCandidates.length} questions available
              for this selection.
            </p>
          </div>

          <button
            type="button"
            className="mq-retry-btn"
            onClick={handleRetryQuestions}
            disabled={
              startingRetry || retryCandidates.length === 0
            }
          >
            {startingRetry
              ? "Preparing your quiz..."
              : `Retry ${Math.min(
                  Number(retryBatchSize) || 10,
                  retryCandidates.length
                )} Questions`}
          </button>
        </section>
      )}

      {activeQuestions.length > 0 && (
        <section className="mq-restart-section">
          <div>
            <h2>Ready for a fresh start?</h2>

            <p>
              You can clear your active review list and build
              a fresh collection as you practise.
            </p>
          </div>

          <button
            type="button"
            className="mq-clear-btn"
            onClick={() => setShowClearConfirmation(true)}
            disabled={clearing}
          >
            Clear and Restart
          </button>
        </section>
      )}

      {showClearConfirmation && (
        <div
          className="mq-confirm-overlay"
          role="presentation"
        >
          <section
            className="mq-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mq-confirm-title"
          >
            <h2 id="mq-confirm-title">
              Start with a clean review list?
            </h2>

            <p>
              This will remove all {activeQuestions.length} questions
              from your active review list.
            </p>

            <p>
              Your quiz attempts, scores and performance history
              will remain safe and unchanged. If you miss these
              questions again in a future quiz, they will appear
              here again.
            </p>

            <div className="mq-confirm-actions">
              <button
                type="button"
                onClick={() => setShowClearConfirmation(false)}
                disabled={clearing}
              >
                Keep my questions
              </button>

              <button
                type="button"
                className="mq-confirm-clear"
                onClick={handleClearAndRestart}
                disabled={clearing}
              >
                {clearing
                  ? "Clearing..."
                  : "Yes, clear and restart"}
              </button>
            </div>
          </section>
        </div>
      )}

      {activeQuestions.length === 0 ? (
        <section className="mq-empty">
          <div className="mq-empty-icon">🎯</div>

          <h2>No active missed questions!</h2>

          <p>
            Your review space is clear. Start another quiz
            and any questions you answer incorrectly will
            appear here again.
          </p>
        </section>
      ) : (
        <section className="mq-question-list">
          {activeQuestions.map((question) => {
            const original = originalQuestions[question.id];

            const isExpanded =
              expandedQuestion === question.id;

            const selectedLetter = getAnswerLetter(
              question.selected_answer
            );

            const correctLetter = getAnswerLetter(
              original?.correction_answer ||
              original?.correct_answer ||
              question.correct_answer
            );

            return (
              <article
                className="mq-question-card"
                key={question.id}
              >
                <div className="mq-card-top">
                  <div className="mq-card-tags">
                    <span className="mq-subject">
                      {question.subject || "General"}
                    </span>

                    <span className="mq-topic">
                      {question.topic || "Uncategorised"}
                    </span>
                  </div>

                  <span
                    className={`mq-status ${question.status || "pending"}`}
                  >
                    {question.status || "pending"}
                  </span>
                </div>

                <div className="mq-question-heading">
                  <span className="mq-question-label">
                    QUESTION
                  </span>

                  <h2>
                    <MathText
                      text={question.question_text || ""}
                    />
                  </h2>
                </div>

                <div className="mq-answer-summary">
                  <div className="mq-answer wrong">
                    <span>Your answer</span>

                    <strong>
                      {getOptionText(
                        original,
                        question.selected_answer
                      )}
                    </strong>
                  </div>

                  <div className="mq-answer correct">
                    <span>Correct answer</span>

                    <strong>
                      {getOptionText(
                        original,
                        original?.correction_answer ||
                        original?.correct_answer ||
                        question.correct_answer
                      )}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="mq-expand-btn"
                  onClick={() => toggleQuestion(question)}
                >
                  {isExpanded
                    ? "Hide full question"
                    : "View full question and options"}

                  <span>{isExpanded ? "−" : "+"}</span>
                </button>

                {isExpanded && (
                  <div className="mq-full-review">
                    {questionLoading[question.id] ? (
                      <div className="mq-review-loading">
                        <div className="mq-spinner" />
                        <p>Retrieving original question...</p>
                      </div>
                    ) : questionErrors[question.id] ? (
                      <div className="mq-review-error">
                        <p>{questionErrors[question.id]}</p>

                        <button
                          type="button"
                          onClick={() =>
                            retryOriginalQuestion(question)
                          }
                        >
                          Please try again
                        </button>
                      </div>
                    ) : original ? (
                      <>
                        <div className="mq-original-question">
                          <span className="mq-section-label">
                            ORIGINAL QUESTION
                          </span>

                          <h3>
                            <MathText
                              text={
                                original.question_text ||
                                question.question_text ||
                                ""
                              }
                            />
                          </h3>

                          {original.image_url && (
                            <div className="mq-image-wrap">
                              <img
                                src={original.image_url}
                                alt="Original question illustration"
                                className="mq-question-image"
                                loading="lazy"
                              />
                            </div>
                          )}
                        </div>

                        <div className="mq-options-section">
                          <span className="mq-section-label">
                            ANSWER OPTIONS
                          </span>

                          <div className="mq-options-list">
                            {LETTERS.map((letter) => {
                              const option =
                                original[
                                  `option_${letter.toLowerCase()}`
                                ];

                              if (!option) return null;

                              const isSelected =
                                letter === selectedLetter;

                              const isCorrect =
                                letter === correctLetter;

                              return (
                                <div
                                  key={letter}
                                  className={[
                                    "mq-option",
                                    isSelected
                                      ? "selected-option"
                                      : "",
                                    isCorrect
                                      ? "correct-option"
                                      : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" ")}
                                >
                                  <span className="mq-option-letter">
                                    {letter}
                                  </span>

                                  <div className="mq-option-text">
                                    <MathText text={option} />
                                  </div>

                                  {isSelected && (
                                    <span className="mq-option-badge">
                                      Your answer
                                    </span>
                                  )}

                                  {isCorrect && (
                                    <span className="mq-option-badge">
                                      Correct
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {(original.explanation ||
                          question.explanation) && (
                          <div className="mq-explanation">
                            <span className="mq-section-label">
                              EXPLANATION
                            </span>

                            <MathText
                              text={
                                original.explanation ||
                                question.explanation
                              }
                            />
                          </div>
                        )}

                        <button
                          type="button"
                          className="mq-ai-tutor-btn"
                          onClick={() =>
                            setSelectedQuestion({
                              ...question,
                              ...original,
                              question_text:
                                original.question_text ||
                                question.question_text,
                              selected_answer:
                                question.selected_answer,
                              correct_answer: correctLetter,
                              explanation:
                                original.explanation ||
                                question.explanation,
                            })
                          }
                        >
                          ✨ Study this question with AI Tutor
                        </button>
                      </>
                    ) : null}
                  </div>
                )}

                <div className="mq-card-footer">
                  <span>
                    Missed {question.times_missed || 1}{" "}
                    {(question.times_missed || 1) === 1
                      ? "time"
                      : "times"}
                  </span>

                  <div className="mq-actions">
                    <button
                      type="button"
                      disabled={updating === question.id}
                      onClick={() =>
                        changeStatus(question.id, "learning")
                      }
                    >
                      Learning
                    </button>

                    <button
                      type="button"
                      disabled={updating === question.id}
                      onClick={() =>
                        changeStatus(question.id, "mastered")
                      }
                    >
                      Mark mastered
                    </button>

                    {question.status !== "pending" && (
                      <button
                        type="button"
                        disabled={updating === question.id}
                        onClick={() =>
                          changeStatus(question.id, "pending")
                        }
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
