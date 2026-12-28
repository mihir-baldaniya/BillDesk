// Imports
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";

// Components
import BusinessTypeSelector from "../components/BusinessTypeSelector";
import InvoiceTemplateSelector from "../components/InvoiceTemplateSelector";

// APIs
import {
  getInvoiceOptions,
  getInvoicePreferences,
  completeInvoiceSetup,
} from "../services/invoiceApi";

// Styles
import "../styles/InvoiceSetupPage.css";

function InvoiceSetupPage() {
  const navigate = useNavigate();
  const { token } = useOutletContext();

  // Setup States
  const [step, setStep] = useState(1);
  const [businessTypes, setBusinessTypes] = useState([]);
  const [invoiceTemplates, setInvoiceTemplates] = useState([]);
  const [selectedBusinessType, setSelectedBusinessType] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");

  // Page States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  // Load Invoice Setup Information
  useEffect(() => {
    let active = true;

    async function loadSetup() {
      try {
        const preferences = await getInvoicePreferences(token);

        if (active === false) return;

        // Redirect Existing Users
        if (preferences.data.invoiceSetupCompleted) {
          navigate("/invoices", { replace: true });
          return;
        }

        const options = await getInvoiceOptions(token);

        if (active === false) return;

        setBusinessTypes(options.data.businessTypes);
        setInvoiceTemplates(options.data.invoiceTemplates);
      } catch (error) {
        if (active === false) return;

        setLoadFailed(true);
        setError(
          error.response?.data?.message ?? "Unable to load invoice setup",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSetup();

    return () => {
      active = false;
    };
  }, [token, navigate]);

  // Continue to Template Selection
  function handleContinue() {
    if (selectedBusinessType === "") {
      setError("Please select your business type");
      return;
    }

    setError("");
    setStep(2);
  }

  // Return to Business Selection
  function handleBack() {
    setError("");
    setStep(1);
  }

  // Save Invoice Setup
  async function handleSetup() {
    if (saving) return;

    if (selectedTemplate === "") {
      setError("Please select an invoice template");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const result = await completeInvoiceSetup(
        {
          businessType: selectedBusinessType,
          invoiceTemplate: selectedTemplate,
        },
        token,
      );

      if (result.status === true) {
        navigate("/invoices", { replace: true });
        return;
      }

      setError(result.message ?? "Unable to complete invoice setup");
    } catch (error) {
      setError(
        error.response?.data?.message ?? "Unable to complete invoice setup",
      );
    } finally {
      setSaving(false);
    }
  }

  // Loading State
  if (loading) {
    return (
      <div className="invoice-setup-state">
        <span className="invoice-setup-spinner" />
        <p>Loading invoice setup...</p>
      </div>
    );
  }

  // Loading Error
  if (loadFailed) {
    return (
      <div className="invoice-setup-state">
        <p role="alert">{error}</p>
        <button
          className="invoice-setup-btn primary"
          onClick={() => navigate("/business-profile")}
        >
          Business Profile
        </button>
      </div>
    );
  }

  return (
    <main className="invoice-setup-page">
      <div className="invoice-setup-container">
        {/* Page Heading */}
        <header className="invoice-setup-header">
          <h1>Set up your invoices</h1>
          <p>Personalize your invoicing experience for your business.</p>
        </header>

        {/* Setup Progress */}
        <div className="invoice-setup-progress">
          <div
            className={`invoice-setup-step ${step === 1 ? "active" : "completed"}`}
            aria-current={step === 1 ? "step" : undefined}
          >
            <span>1</span>
            Business Type
          </div>

          <div className="invoice-setup-progress-line" />

          <div
            className={`invoice-setup-step ${step === 2 ? "active" : ""}`}
            aria-current={step === 2 ? "step" : undefined}
          >
            <span>2</span>
            Invoice Template
          </div>
        </div>

        {/* Setup Content */}
        <div className="invoice-setup-content">
          {step === 1 ? (
            <BusinessTypeSelector
              businessTypes={businessTypes}
              selectedBusinessType={selectedBusinessType}
              onSelect={setSelectedBusinessType}
            />
          ) : (
            <InvoiceTemplateSelector
              invoiceTemplates={invoiceTemplates}
              selectedTemplate={selectedTemplate}
              onSelect={setSelectedTemplate}
            />
          )}

          {/* Error Message */}
          {error ? (
            <p className="invoice-setup-error" role="alert">
              {error}
            </p>
          ) : null}

          {/* Navigation Buttons */}
          <div className="invoice-setup-actions">
            {step === 1 ? (
              <button
                type="button"
                className="invoice-setup-btn secondary"
                onClick={() => navigate("/")}
              >
                <FiArrowLeft />
                Back
              </button>
            ) : (
              <button
                type="button"
                className="invoice-setup-btn secondary"
                onClick={handleBack}
                disabled={saving}
              >
                <FiArrowLeft />
                Back
              </button>
            )}

            {step === 1 ? (
              <button
                type="button"
                className="invoice-setup-btn primary"
                onClick={handleContinue}
                disabled={selectedBusinessType === ""}
              >
                Continue
                <FiArrowRight />
              </button>
            ) : (
              <button
                type="button"
                className="invoice-setup-btn primary"
                onClick={handleSetup}
                disabled={saving ? true : selectedTemplate === ""}
              >
                {saving ? "Saving..." : "Complete Setup"}
                <FiArrowRight />
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default InvoiceSetupPage;