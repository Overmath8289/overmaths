
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";

const subjects = [
  {
    name: "Mathematics",
    code: "MTH",
    description: "Build confidence in calculations and problem-solving.",
    icon: "∑",
    color: "violet",
  },
  {
    name: "Physics",
    code: "PHY",
    description: "Understand concepts, laws, and practical applications.",
    icon: "⚛",
    color: "blue",
  },
  {
    name: "Chemistry",
    code: "CHM",
    description: "Master reactions, equations, and chemical principles.",
    icon: "⚗",
    color: "orange",
  },
  {
    name: "Biology",
    code: "BIO",
    description: "Explore living things and biological systems.",
    icon: "⌘",
    color: "green",
  },
];

const steps = [
  {
    number: "01",
    title: "Choose your learning path",
    description: "Select your exam, subject, or university course.",
  },
  {
    number: "02",
    title: "Practise with purpose",
    description:
      "Answer questions and build confidence one session at a time.",
  },
  {
    number: "03",
    title: "Track your progress",
    description:
      "Review your performance and discover where to improve.",
  },
];

const showcaseFeatures = [
  {
    number: "01",
    category: "PRACTISE AND IMPROVE",
    title: "Smart Practice",
    description:
      "Build your knowledge with focused questions across your subjects and topics.",
    icon: "✦",
    color: "purple",
    points: ["Subject-based practice", "Topic-focused questions", "Learn at your pace"],
    label: "PRACTISE SMARTER",
  },
  {
    number: "02",
    category: "EXAM PREPARATION",
    title: "Mock Examinations",
    description:
      "Experience structured examinations and test your readiness under timed conditions.",
    icon: "◷",
    color: "orange",
    points: ["Timed examination sessions", "Realistic exam experience", "Review your results"],
    label: "BE EXAM READY",
  },
  {
    number: "03",
    category: "KNOW YOUR PERFORMANCE",
    title: "Performance Tracking",
    description:
      "Understand your progress, identify weak areas and see how your preparation is developing.",
    icon: "↗",
    color: "blue",
    points: ["Performance insights", "Topic mastery", "Personal progress journey"],
    label: "TRACK YOUR GROWTH",
  },
  {
    number: "04",
    category: "YOUR PERSONAL AI TUTOR",
    title: "AI Study Coach",
    description:
      "Get learning support that helps you understand mistakes and revisit difficult questions.",
    icon: "✧",
    color: "purple",
    points: ["Mistake-based learning", "AI explanations", "Revisit missed questions"],
    label: "LEARN WITH GUIDANCE",
  },
  {
    number: "05",
    category: "MAKE IT YOUR EXAM",
    title: "Personalised Exam Creation",
    description:
      "Create an examination experience around your own subjects, targets and preparation needs.",
    icon: "▤",
    color: "orange",
    points: ["Choose your subjects", "Set examination targets", "Customise your exam"],
    label: "YOUR EXAM. YOUR RULES.",
  },
  {
    number: "06",
    category: "BUILD A DAILY HABIT",
    title: "Daily Missions",
    description:
      "Stay active with focused daily learning goals that keep your preparation moving forward.",
    icon: "◎",
    color: "green",
    points: ["Daily learning goals", "Focused activities", "Consistent preparation"],
    label: "MAKE EVERY DAY COUNT",
  },
  {
    number: "07",
    category: "MASTER EVERY TOPIC",
    title: "Revision and Topic Mastery",
    description:
      "Strengthen your understanding by revisiting topics and working on areas that need attention.",
    icon: "⌘",
    color: "blue",
    points: ["Structured revision", "Topic-level improvement", "Strengthen weak areas"],
    label: "MASTER YOUR SUBJECTS",
  },
  {
    number: "08",
    category: "LEARN THROUGH CHALLENGE",
    title: "Battle Arena",
    description:
      "Bring excitement into learning through competitive academic challenges.",
    icon: "⚔",
    color: "orange",
    points: ["Academic challenges", "Test your knowledge", "Challenge yourself"],
    label: "READY FOR THE CHALLENGE?",
  },
  {
    number: "09",
    category: "CELEBRATE YOUR PROGRESS",
    title: "Achievements and Streaks",
    description:
      "Recognise your effort, celebrate milestones and stay motivated as you learn.",
    icon: "★",
    color: "purple",
    points: ["Learning milestones", "Achievement tracking", "Consistency streaks"],
    label: "EVERY STEP COUNTS",
  },
];

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true">{diagonal ? "↗" : "→"}</span>;
}

function Brand({ onClick, footer = false }) {
  return (
    <button
      className={`brand${footer ? " footer-brand-button" : ""}`}
      type="button"
      onClick={onClick}
      aria-label="Overmaths home"
    >
      <img
        src="/images/overmaths-logo.png"
        alt="Overmaths — Learn, Practise, Grow"
        className="brand-logo-image"
      />
    </button>
  );
}

function FeatureShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const activeFeature = showcaseFeatures[activeIndex];

  const nextFeature = () => {
    setActiveIndex((current) => (current + 1) % showcaseFeatures.length);
  };

  const previousFeature = () => {
    setActiveIndex(
      (current) =>
        (current - 1 + showcaseFeatures.length) % showcaseFeatures.length
    );
  };

  useEffect(() => {
    if (paused) return undefined;

    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % showcaseFeatures.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [paused]);

  return (
    <div
      className="feature-showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setPaused(false);
        }
      }}
      aria-label="Explore Overmaths features"
    >
      <div className="showcase-topline">
        <span>
          <span className="showcase-live-dot" />
          INSIDE OVERMATHS
        </span>
        <span className="showcase-counter">
          {String(activeIndex + 1).padStart(2, "0")} /{" "}
          {String(showcaseFeatures.length).padStart(2, "0")}
        </span>
      </div>

      <div className="showcase-card-content" key={activeFeature.number}>
        <div className={`showcase-feature-icon ${activeFeature.color}`}>
          {activeFeature.icon}
        </div>

        <span className="showcase-category">{activeFeature.category}</span>

        <h2>{activeFeature.title}</h2>

        <p className="showcase-description">
          {activeFeature.description}
        </p>

        <div className="showcase-points">
          {activeFeature.points.map((point) => (
            <div className="showcase-point" key={point}>
              <span>✓</span>
              {point}
            </div>
          ))}
        </div>

        <div className="showcase-bottom-label">
          {activeFeature.label}
        </div>
      </div>

      <div className="showcase-controls">
        <div className="showcase-indicators">
          {showcaseFeatures.map((feature, index) => (
            <button
              key={feature.number}
              type="button"
              className={`showcase-indicator ${
                index === activeIndex ? "active" : ""
              }`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show ${feature.title}`}
              aria-current={index === activeIndex ? "true" : undefined}
            />
          ))}
        </div>

        <div className="showcase-arrows">
          <button
            type="button"
            onClick={previousFeature}
            aria-label="Previous feature"
          >
            ←
          </button>
          <button
            type="button"
            onClick={nextFeature}
            aria-label="Next feature"
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}

function LandingPage() {
  const navigate = useNavigate();

  const goTo = (path) => navigate(path);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="overmaths-site">
      <header className="site-header">
        <Brand onClick={scrollToTop} />

        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#home">Home</a>
          <a href="#subjects">Subjects</a>
          <a href="#how-it-works">How it works</a>
          <a href="#premium">Premium</a>
          <a href="#about">About</a>
        </nav>

        <div className="header-actions">
          <button
            className="nav-login"
            type="button"
            onClick={() => goTo("/login")}
          >
            Log in
          </button>

          <button
            className="nav-register"
            type="button"
            onClick={() => goTo("/register")}
          >
            Get started <Arrow />
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" />
              YOUR LEARNING JOURNEY STARTS HERE
            </span>

            <h1>
              Prepare smarter.
              <br />
              <span>Achieve more.</span>
            </h1>

            <p className="hero-text">
              Your goals deserve more than guesswork. Practise with purpose,
              strengthen your understanding, and build the confidence to face
              your next examination.
            </p>

            <div className="hero-actions">
              <button
                className="hero-primary"
                type="button"
                onClick={() => goTo("/register")}
              >
                Start learning <Arrow />
              </button>

              <a className="hero-secondary" href="#how-it-works">
                Discover how it works <Arrow diagonal />
              </a>
            </div>

            <div className="trust-row">
              <span><b>✓</b> Learn at your pace</span>
              <span><b>✓</b> Practise by subject</span>
              <span><b>✓</b> Monitor your progress</span>
            </div>
          </div>

          <div className="hero-visual showcase-visual">
            <FeatureShowcase />
            <div className="showcase-caption">
              JAMB · WAEC · NECO · UNIVERSITY
            </div>
          </div>
        </section>

        <section className="stats-strip" aria-label="Overmaths benefits">
          <div className="stat-block">
            <strong>One platform</strong>
            <span>For your learning journey</span>
          </div>

          <div className="stat-divider" />

          <div className="stat-block">
            <strong>Flexible practice</strong>
            <span>Study on your schedule</span>
          </div>

          <div className="stat-divider" />

          <div className="stat-block">
            <strong>Clear progress</strong>
            <span>Know what to work on next</span>
          </div>

          <div className="stat-divider" />

          <div className="stat-block">
            <strong>More confidence</strong>
            <span>Prepare with a plan</span>
          </div>
        </section>

        <section className="subjects-section section-pad" id="subjects">
          <div className="section-heading">
            <span className="eyebrow">YOUR STUDY SPACE</span>
            <h2>Make every practice session count.</h2>
            <p>
              Focus on the subjects and courses that matter to your goals.
              Build your understanding one question at a time.
            </p>
          </div>

          <div className="subject-grid">
            {subjects.map((subject) => (
              <article className="subject-item" key={subject.code}>
                <div className={`subject-icon ${subject.color}`}>
                  {subject.icon}
                </div>

                <span className="subject-code">{subject.code}</span>
                <h3>{subject.name}</h3>
                <p>{subject.description}</p>

                <button
                  className="subject-link"
                  type="button"
                  onClick={() => goTo("/register")}
                >
                  Start practising <Arrow />
                </button>
              </article>
            ))}
          </div>

          <p className="subjects-note">
            More subjects and university courses can be explored in your
            learning dashboard.
          </p>
        </section>

        <section className="how-section section-pad" id="how-it-works">
          <div className="how-copy">
            <span className="eyebrow">SIMPLE BY DESIGN</span>
            <h2>A better way to prepare for your next step.</h2>
            <p>
              Turn your study time into a consistent habit with a learning
              experience designed to help you focus and keep moving forward.
            </p>

            <button
              className="hero-primary"
              type="button"
              onClick={() => goTo("/register")}
            >
              Begin your journey <Arrow />
            </button>
          </div>

          <div className="steps-list">
            {steps.map((step) => (
              <article className="step" key={step.number}>
                <span className="step-number">{step.number}</span>

                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>

                <span className="step-arrow">↗</span>
              </article>
            ))}
          </div>
        </section>

        <section className="premium-section section-pad" id="premium">
          <div className="premium-copy">
            <span className="premium-eyebrow">
              THE NEXT LEVEL OF PREPARATION
            </span>

            <h2>Ready to take your learning further?</h2>

            <p>
              Explore Overmaths Premium for an enhanced learning experience
              built for students who want to take their preparation seriously.
            </p>

            <div className="premium-features">
              <div className="premium-feature">
                <span>✓</span> A more focused study experience
              </div>
              <div className="premium-feature">
                <span>✓</span> Tools to support consistent practice
              </div>
              <div className="premium-feature">
                <span>✓</span> A dedicated space for your learning goals
              </div>
            </div>

            <button
              className="premium-action"
              type="button"
              onClick={() => goTo("/premium-upgrade")}
            >
              Explore Premium <Arrow />
            </button>

            <small className="premium-note">
              Available features depend on your current Overmaths subscription.
            </small>
          </div>

          <div className="premium-art" aria-hidden="true">
            <div className="premium-orbit orbit-one" />
            <div className="premium-orbit orbit-two" />

            <div className="premium-glass-card">
              <span className="premium-crown">✦</span>
              <small>YOUR NEXT CHAPTER</small>
              <strong>
                Learn with
                <br />
                more purpose.
              </strong>
              <span className="premium-card-line" />
              <span className="premium-card-footer">
                OVERMATHS PREMIUM
              </span>
            </div>

            <span className="premium-bubble bubble-one">Focus</span>
            <span className="premium-bubble bubble-two">Progress</span>
          </div>
        </section>

        <section className="about-section section-pad" id="about">
          <div className="about-copy">
            <span className="eyebrow">ABOUT OVERMATHS</span>
            <h2>Built around your ambition.</h2>

            <p>
              Overmaths is a learning and practice platform created to help
              students approach their examinations and academic goals with
              greater structure, clarity, and confidence.
            </p>

            <p>
              Whether you are preparing for an external examination or studying
              university courses, the aim is to make purposeful practice a
              natural part of your learning journey.
            </p>

            <button
              className="text-link"
              type="button"
              onClick={() => goTo("/register")}
            >
              Start learning with Overmaths <Arrow />
            </button>
          </div>

          <div className="about-visual">
            <div className="about-orbit" />

            <div className="about-center">
              <span className="about-logo">O</span>
              <strong>Over<span>maths</span></strong>
              <small>LEARN · PRACTISE · GROW</small>
            </div>

            <div className="about-floating about-float-top">
              Your goals matter.
            </div>

            <div className="about-floating about-float-bottom">
              Keep moving forward ↗
            </div>
          </div>
        </section>

        <section className="final-cta">
          <div className="final-cta-content">
            <span className="eyebrow cta-eyebrow">
              YOUR FUTURE IS WORTH THE EFFORT
            </span>

            <h2>
              Take the next step
              <br />
              towards your goals.
            </h2>

            <p>
              Start building better study habits today. Your next achievement
              begins with one focused session.
            </p>

            <div className="hero-actions">
              <button
                className="hero-primary"
                type="button"
                onClick={() => goTo("/register")}
              >
                Create your account <Arrow />
              </button>

              <button
                className="cta-login"
                type="button"
                onClick={() => goTo("/login")}
              >
                Already a member? Log in
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand onClick={scrollToTop} footer />
            <p>Prepare smarter. Practise with purpose. Keep achieving.</p>
          </div>

          <div className="footer-column">
            <h4>Explore</h4>
            <a href="#subjects">Subjects</a>
            <a href="#how-it-works">How it works</a>
            <a href="#premium">Premium</a>
          </div>

          <div className="footer-column">
            <h4>Your account</h4>
            <button type="button" onClick={() => goTo("/register")}>
              Create account
            </button>
            <button type="button" onClick={() => goTo("/login")}>
              Log in
            </button>
            <button type="button" onClick={() => goTo("/dashboard")}>
              Dashboard
            </button>
          </div>

          <div className="footer-column">
            <h4>Learn more</h4>
            <a href="#about">About Overmaths</a>
            <button
              type="button"
              onClick={() => goTo("/premium-upgrade")}
            >
              Premium access
            </button>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Overmaths. All rights reserved.
          </span>
          <span>Built to support your learning journey.</span>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
