// Imports
import { FiFileText } from "react-icons/fi";

// Styles
import "../styles/BusinessTerms.css";

// Terms Configuration
const TERMS_URL = import.meta.env.VITE_TERMS_URL?.trim() || "";

const TERMS_VERSION = import.meta.env.VITE_TERMS_VERSION?.trim() || "";

// Validate Published Terms Configuration
export function hasPublishedTerms(version) {
  if (!TERMS_URL || !version || version !== TERMS_VERSION) {
    return false;
  }

  try {
    const url = new URL(TERMS_URL, window.location.origin);

    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}

function BusinessTerms({
  accepted = false,
  termsVersion = "",
  loading = false,
  error = "",
  onChange,
}) {
  // Check Terms Availability
  const termsAvailable = hasPublishedTerms(termsVersion);

  // Handle Terms Acceptance
  function handleChange(event) {
    onChange(event.target.checked);
  }

  // Frontend UI
  return (
    <>
      <section className="business-setup-card">
        {/* Section Heading */}
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiFileText aria-hidden="true" />
          </div>

          <h3>Terms & conditions</h3>
        </div>

        {/* Terms Acceptance */}
        <div className="business-terms-content">
          {termsAvailable ? (
            <>
              <label className="business-terms-checkbox">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={handleChange}
                  disabled={loading}
                  aria-invalid={Boolean(error)}
                />

                <span>
                  I have read and agree to the{" "}
                  <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">
                    Terms and Conditions
                  </a>
                  .
                </span>
              </label>

              <p className="business-terms-version">
                Terms version: {termsVersion}
              </p>
            </>
          ) : (
            <div className="business-terms-unavailable" role="alert">
              Terms and conditions are currently unavailable. Please try again
              later.
            </div>
          )}

          {error && (
            <small className="business-field-error" role="alert">
              {error}
            </small>
          )}
        </div>
      </section>
    </>
  );
}

export default BusinessTerms;
