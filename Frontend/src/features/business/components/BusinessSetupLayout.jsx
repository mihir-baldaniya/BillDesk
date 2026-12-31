// Imports
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
} from "react-icons/fi";

// Styles
import "../styles/BusinessSetupLayout.css";

// Business Setup Steps
const setupSteps = [
  {
    number: 1,
    label: "Country",
    title: "Where you bill",
    description: "Choose the country and currency for your business.",
  },
  {
    number: 2,
    label: "Business",
    title: "Your business",
    description: "Enter the business information shown on your documents.",
  },
  {
    number: 3,
    label: "Address & tax",
    title: "Address and tax",
    description: "Configure your business address and tax information.",
  },
  {
    number: 4,
    label: "Payments",
    title: "Getting paid",
    description: "Add your bank details and business signature.",
  },
];

function BusinessSetupLayout({
  currentStep = 1,
  completedSteps = [],
  children,
  loading = false,
  disabled = false,
  error = "",
  continueLabel = "",
  onBack,
  onContinue,
  onSkipSetup,
  onSkipStep,
}) {
  // Current Setup Information
  const totalSteps = setupSteps.length;

  const step =
    setupSteps.find(
      (item) => item.number === currentStep,
    ) || setupSteps[0];

  const isFirstStep = step.number === 1;
  const isLastStep = step.number === totalSteps;

  // Submit Current Step
  function handleSubmit(event) {
    event.preventDefault();

    if (loading || disabled || !onContinue) {
      return;
    }

    onContinue();
  }

  // Frontend UI
  return (
    <>
      <section className="business-setup-layout">
        <div className="business-setup-container">
          {/* Setup Header */}
          <header className="business-setup-header">
            <h2>Business setup</h2>

            {onSkipSetup && (
              <button
                type="button"
                className="business-setup-skip-btn"
                onClick={onSkipSetup}
                disabled={loading}
              >
                Skip setup
              </button>
            )}
          </header>

          {/* Setup Progress */}
          <ol
            className="business-setup-progress"
            aria-label="Business setup progress"
          >
            {setupSteps.map((item) => {
              const isActive =
                item.number === step.number;

              const isCompleted =
                completedSteps.includes(item.number);

              return (
                <li
                  key={item.number}
                  aria-current={
                    isActive ? "step" : undefined
                  }
                  className={[
                    "business-progress-step",
                    isActive ? "active" : "",
                    isCompleted ? "completed" : "",
                  ].join(" ")}
                >
                  <div className="business-progress-bar" />

                  <div className="business-progress-label">
                    {isCompleted && (
                      <FiCheck aria-hidden="true" />
                    )}

                    <span>{item.label}</span>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Step Introduction */}
          <div className="business-setup-intro">
            <span className="business-setup-step-count">
              Step {step.number} of {totalSteps}
            </span>

            <h1>{step.title}</h1>

            <p>{step.description}</p>
          </div>

          {/* Setup Form */}
          <form
            className="business-setup-form"
            onSubmit={handleSubmit}
            aria-busy={loading}
          >
            <fieldset
              className="business-setup-content"
              disabled={loading}
            >
              {children}
            </fieldset>

            {/* API Error Message */}
            {error && (
              <div
                className="business-setup-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="business-setup-navigation">
              {!isFirstStep && onBack && (
                <button
                  type="button"
                  className="business-setup-back-btn"
                  onClick={onBack}
                  disabled={loading}
                >
                  <FiArrowLeft aria-hidden="true" />
                  Back
                </button>
              )}

              <div className="business-setup-actions">
                {onSkipStep && (
                  <button
                    type="button"
                    className="business-setup-skip-btn"
                    onClick={onSkipStep}
                    disabled={loading}
                  >
                    Skip this step
                  </button>
                )}

                <button
                  type="submit"
                  className="business-setup-continue-btn"
                  disabled={
                    loading || disabled || !onContinue
                  }
                >
                  {loading ? (
                    <>
                      <span
                        className="business-setup-spinner"
                        aria-hidden="true"
                      />

                      Please wait...
                    </>
                  ) : (
                    <>
                      {continueLabel ||
                        (isLastStep
                          ? "Start billing"
                          : "Continue")}

                      <FiArrowRight aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}

export default BusinessSetupLayout;