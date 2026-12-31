// Imports
import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

// Styles
import "../styles/TermsAndConditionsPage.css";

function TermsAndConditionsPage() {
  // Frontend UI
  return (
    <>
      <main className="terms-page">
        <div className="terms-container">
          {/* Page Navigation */}
          <Link to="/" className="terms-back-btn">
            <FiArrowLeft />
            Back to home
          </Link>

          {/* Page Header */}
          <header className="terms-header">
            <h1>Terms and Conditions</h1>
          </header>

          {/* Terms Content */}
          <section className="terms-section">
            <p>
              Our Terms and Conditions are currently being prepared
              and are not yet available.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}

export default TermsAndConditionsPage;