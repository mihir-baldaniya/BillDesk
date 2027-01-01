// Imports
import { useEffect, useState } from "react";
import {
  FiRefreshCw,
  FiCheck,
  FiArrowRight,
  FiArrowLeft,
} from "react-icons/fi";
// Components
import BusinessConfigurationStep from "./steps/BusinessConfigurationStep";
import AddressTaxStep from "./steps/AddressTaxStep";
import BankingStep from "./steps/BankingStep";
import BusinessSelector from "./BusinessSelector";
import CustomDropdown from "../../../shared/components/CustomDropdown";
import MessageModal from "../../../shared/components/MessageModal";
import { hasPublishedTerms } from "./BusinessTerms";
// Confirmation Provider
import { useConfirm } from "../../../app/providers/ConfirmProvider";
// API Services
import {
  getBusinessOptions,
  migrateBusinessProfile,
} from "../services/businessApi";
// Business Utilities
import {
  applyCountryDefaults,
  updateBusinessConfiguration,
} from "../utils/businessDefaults";
import {
  createMigrationConfiguration,
  createMigrationBusiness,
  createMigrationAddressTax,
  createMigrationBanking,
  createMigrationSavedBank,
  getLegacyBankCode,
  validateLegacyBankCodeAction,
  createMigrationRequest,
} from "../utils/legacyMigration";
// Validation
import {
  validateBusinessConfiguration,
  validateBusinessInformation,
} from "../utils/businessValidation";
import { validateAddressTax } from "../utils/taxValidation";
import { validateBankingInformation } from "../utils/bankingValidation";
// Styles
import "../styles/BusinessSetupLayout.css";
import "../styles/BusinessSetupPage.css";
import "../styles/BusinessSetupSteps.css";
import "../styles/LegacyBusinessMigration.css";
// Migration Steps
const migrationSteps = [
  "Configuration",
  "Business",
  "Address and tax",
  "Payments",
];
// Legacy Banking Code Actions
const bankingCodeActions = [
  {
    value: "transfer",
    label: "Transfer existing code",
  },
  {
    value: "remove",
    label: "Remove old banking code permanently",
  },
];
// Legacy Business Migration
function LegacyBusinessMigration({ details, options, token, onSaved }) {
  const confirm = useConfirm();
  // Migration Navigation
  const [started, setStarted] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  // Existing Business Information
  const [configuration, setConfiguration] = useState(() =>
    createMigrationConfiguration(options, details)
  );
  const [business, setBusiness] = useState(() =>
    createMigrationBusiness(options, details)
  );
  const [addressTax, setAddressTax] = useState(() =>
    createMigrationAddressTax(details)
  );
  const [banking, setBanking] = useState(() => createMigrationBanking(details));
  // Existing Banking Information
  const [savedBank, setSavedBank] = useState(() => createMigrationSavedBank(details));
  const [resetBankDetails, setResetBankDetails] = useState(false);
  const [legacyBankCodeAction, setLegacyBankCodeAction] = useState("");
  // Terms and Migration Confirmation
  const [confirmed, setConfirmed] = useState(false);
  const [acceptedTermsVersion, setAcceptedTermsVersion] = useState(
    details.termsAccepted === true &&
      details.termsVersion === options.termsVersion
      ? options.termsVersion
      : ""
  );
  // Request and Error States
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const busy = saving || confirming;
  // Migration Information
  const legacyBankCode = getLegacyBankCode(details);
  const termsVersion = options.termsVersion || "";
  const termsAccepted =
    Boolean(termsVersion) && acceptedTermsVersion === termsVersion;
  const existingTermsAccepted =
    details.termsAccepted === true && details.termsVersion === termsVersion;
  const termsAvailable =
    existingTermsAccepted || hasPublishedTerms(termsVersion);
  // Country Options
  const countries = options.countries.map((country) => ({
    value: country.code,
    label: country.name,
    description: country.code,
  }));
  const country = options.countries.find(
    (item) => item.code === configuration.countryCode
  );
  // Country-Specific Options
  const tax = useMigrationCountryOptions(
    token,
    started ? configuration.countryCode : "",
    "taxOptions"
  );
  const bank = useMigrationCountryOptions(
    token,
    started ? banking.bankCountryCode : "",
    "bankingOptions"
  );
  // Clear Field Error
  function clearError(name) {
    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
    setError("");
  }
  // Restore Latest Saved Profile Data
  function resetMigrationForm() {
    setConfiguration(createMigrationConfiguration(options, details));
    setBusiness(createMigrationBusiness(options, details));
    setAddressTax(createMigrationAddressTax(details));
    setBanking(createMigrationBanking(details));
    setSavedBank(createMigrationSavedBank(details));
    setResetBankDetails(false);
    setLegacyBankCodeAction("");
    setConfirmed(false);
    setAcceptedTermsVersion(existingTermsAccepted ? termsVersion : "");
    setCurrentStep(1);
    setErrors({});
    setError("");
  }
  // Start Profile Migration
  function handleStart() {
    resetMigrationForm();
    setStarted(true);
  }
  // Update Business Configuration
  function handleConfigurationChange(name, value) {
    setConfiguration((previous) =>
      updateBusinessConfiguration(previous, name, value)
    );
    clearError(name);
  }
  // Change Business Country
  function handleCountryChange(countryCode) {
    const selectedCountry = options.countries.find(
      (item) => item.code === countryCode
    );
    if (!selectedCountry) return;
    setConfiguration((previous) => {
      const result = applyCountryDefaults(previous, selectedCountry, options);
      // Preserve Existing Currency on First Selection
      if (!previous.countryCode && previous.defaultCurrency) {
        result.defaultCurrency = previous.defaultCurrency;
      }
      return result;
    });
    setBusiness((previous) => ({
      ...previous,
      phoneCountryCode: previous.phoneCountryCode || countryCode,
    }));
    setErrors({});
    setError("");
  }
  // Update Business Information
  function handleBusinessChange(name, value) {
    setBusiness((previous) => ({
      ...previous,
      [name]: value,
    }));
    clearError(name);
  }
  // Update Address and Tax Information
  function handleAddressTaxChange(name, value) {
    setAddressTax((previous) => {
      const result = {
        ...previous,
        [name]: value,
      };
      if (name === "taxIdType" && previous.taxIdType !== value) {
        const identifier = tax.data?.taxIdTypes.find(
          (item) => item.key === value
        );
        result.taxLabel = value === "custom" ? "" : identifier?.name || "";
      }
      return result;
    });
    clearError(name);
  }
  // Change Bank Country
  async function handleBankCountryChange(countryCode) {
    if (busy || countryCode === banking.bankCountryCode) return;
    const selectedCountry = options.countries.find(
      (item) => item.code === countryCode
    );
    if (!selectedCountry) return;
    if (banking.bankCountryCode) {
      setConfirming(true);
      let accepted;
      try {
        accepted = await confirm({
          type: "warning",
          title: "Change bank country?",
          message:
            "Changing the bank country will clear existing banking information when the migration is saved. Do you want to continue?",
          confirmText: "Change country",
          cancelText: "Cancel",
        });
      } finally {
        setConfirming(false);
      }
      if (!accepted) return;
      setResetBankDetails(true);
      setBanking((previous) => ({
        ...createMigrationBanking({
          bankCountryCode: countryCode,
        }),
        showSignatureOnInvoice: previous.showSignatureOnInvoice,
      }));
    } else {
      setBanking((previous) => ({
        ...previous,
        bankCountryCode: countryCode,
      }));
    }
    setErrors({});
    setError("");
  }
  // Update Banking Information
  function handleBankingChange(name, value) {
    setBanking((previous) => ({
      ...previous,
      [name]: value,
    }));
    clearError(name);
  }
  // Update Payment Visibility
  function handleVisibilityChange(name, value) {
    setBanking((previous) => ({
      ...previous,
      paymentVisibility: {
        ...previous.paymentVisibility,
        [name]: value,
      },
    }));
    clearError(`paymentVisibility.${name}`);
  }
  // Prepare Business Request
  function getBusinessRequest() {
    const result = { ...business };
    delete result.customLabel;
    return result;
  }
  // Validate Migration Step
  function validateStep(step) {
    if (step === 1) {
      return validateBusinessConfiguration(configuration, options);
    }
    if (step === 2) {
      return validateBusinessInformation(getBusinessRequest(), options);
    }
    if (step === 3) {
      if (!tax.data) {
        return {
          status: false,
          errors: {
            countryCode: "Please load country tax options",
          },
        };
      }
      return validateAddressTax(
        addressTax,
        configuration.countryCode,
        tax.data
      );
    }
    if (!bank.data) {
      return {
        status: false,
        errors: {
          bankCountryCode: "Please select a valid bank country",
        },
      };
    }
    return validateBankingInformation(
      banking,
      bank.data,
      savedBank,
      resetBankDetails
    );
  }
  // Continue Migration
  function handleContinue() {
    if (busy) return;
    const validation = validateStep(currentStep);
    setErrors(validation.errors || {});
    setError("");
    if (!validation.status) return;
    setCurrentStep((previous) => Math.min(previous + 1, migrationSteps.length));
  }
  // Return to Previous Step
  function handleBack() {
    if (busy) return;
    setErrors({});
    setError("");
    setCurrentStep((previous) => Math.max(previous - 1, 1));
  }
  // Cancel Migration Without Saving
  async function handleCancel() {
    if (busy) return;
    setConfirming(true);
    let accepted;
    try {
      accepted = await confirm({
        type: "warning",
        title: "Cancel profile upgrade?",
        message:
          "Your existing saved business profile will remain unchanged. Unsaved migration changes will be discarded.",
        confirmText: "Cancel upgrade",
        cancelText: "Continue editing",
      });
    } finally {
      setConfirming(false);
    }
    if (!accepted) return;
    resetMigrationForm();
    setStarted(false);
  }
  // Complete Business Profile Migration
  async function handleMigration() {
    if (busy) return;
    setError("");
    setErrors({});
    // Validate All Migration Steps
    let addressValidation;
    let bankingValidation;
    for (let step = 1; step <= migrationSteps.length; step++) {
      const validation = validateStep(step);
      if (!validation.status) {
        setCurrentStep(step);
        setErrors(validation.errors || {});
        setError("Please review the entered information");
        return;
      }
      if (step === 3) addressValidation = validation;
      if (step === 4) bankingValidation = validation;
    }
    // Validate Existing Banking Code
    const legacyError = validateLegacyBankCodeAction(
      legacyBankCode,
      legacyBankCodeAction,
      bankingValidation.data
    );
    if (legacyError) {
      setErrors({ legacyBankCodeAction: legacyError });
      return;
    }
    // Validate Existing Signature
    if (banking.showSignatureOnInvoice && !details.signature) {
      setErrors({
        showSignatureOnInvoice: "No saved business signature is available",
      });
      return;
    }
    // Validate Migration Confirmation
    if (!confirmed) {
      setError("Please confirm your reviewed business information");
      return;
    }
    if (!termsAvailable || !termsAccepted) {
      setError("Please review and accept the published terms and conditions");
      return;
    }
    // Prepare Migration Request
    const requestData = createMigrationRequest({
      configuration,
      business: getBusinessRequest(),
      addressTax: addressValidation.data,
      banking: bankingValidation.data,
      legacyBankCodeAction,
      confirmMigration: confirmed,
      termsAccepted,
      termsVersion,
    });
    setSaving(true);
    try {
      const response = await migrateBusinessProfile(requestData, token);
      if (
        !response.data.status ||
        response.data.data?.setupStatus !== "completed"
      ) {
        setError(response.data.message || "Unable to upgrade business profile");
        return;
      }
      onSaved(
        response.data.message || "Business profile upgraded successfully"
      );
    } catch (error) {
      setErrors(error.response?.data?.errors || {});
      setError(
        error.response?.data?.message || "Unable to upgrade business profile"
      );
    } finally {
      setSaving(false);
    }
  }
  // Handle Form Submission
  function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    if (currentStep < migrationSteps.length) {
      handleContinue();
    } else {
      handleMigration();
    }
  }
  // Profile Upgrade Introduction
  if (!started) {
    return (
      <>
        <section className="legacy-migration-card">
          <div className="legacy-migration-header">
            <div className="legacy-migration-icon">
              <FiRefreshCw aria-hidden="true" />
            </div>
            <div>
              <h3>Upgrade your business profile</h3>
              <p>
                Review your information to access new business settings and
                international billing features.
              </p>
            </div>
          </div>
          <ul className="legacy-migration-benefits">
            <li>
              <FiCheck aria-hidden="true" />
              Existing invoices remain unchanged
            </li>
            <li>
              <FiCheck aria-hidden="true" />
              Business logo and signature preserved
            </li>
            <li>
              <FiCheck aria-hidden="true" />
              Review your saved business information
            </li>
          </ul>
          <button
            type="button"
            className="legacy-migration-primary-btn"
            onClick={handleStart}
          >
            Upgrade business profile
            <FiArrowRight aria-hidden="true" />
          </button>
        </section>
      </>
    );
  }
  // Frontend UI
  return (
    <>
      <section className="legacy-migration-card">
        {/* Migration Heading */}
        <div className="legacy-migration-header">
          <div className="legacy-migration-icon">
            <FiRefreshCw aria-hidden="true" />
          </div>
          <div>
            <h3>Upgrade business profile</h3>
            <p>
              Step {currentStep} of {migrationSteps.length}
            </p>
          </div>
        </div>
        {/* Migration Progress */}
        <ol className="legacy-migration-progress">
          {migrationSteps.map((label, index) => (
            <li
              key={label}
              aria-current={currentStep === index + 1 ? "step" : undefined}
              className={index + 1 <= currentStep ? "active" : ""}
            >
              <div />
              <span>{label}</span>
            </li>
          ))}
        </ol>
        {/* Migration Form */}
        <form onSubmit={handleSubmit}>
          <fieldset className="legacy-migration-form" disabled={busy}>
            {/* Step 1 - Configuration */}
            {currentStep === 1 && (
              <BusinessConfigurationStep
                data={configuration}
                options={options}
                errors={errors}
                loading={busy}
                onChange={handleConfigurationChange}
                onCountryChange={handleCountryChange}
              />
            )}
            {/* Step 2 - Business Information */}
            {currentStep === 2 && (
              <MigrationBusinessFields
                data={business}
                options={options}
                errors={errors}
                disabled={busy}
                onChange={handleBusinessChange}
              />
            )}
            {/* Step 3 - Address and Tax */}
            {currentStep === 3 && (
              <>
                {tax.loading && (
                  <p className="legacy-migration-notice">
                    Loading tax options...
                  </p>
                )}
                {tax.error && (
                  <MigrationOptionsError
                    error={tax.error}
                    onRetry={tax.retry}
                  />
                )}
                {tax.data && (
                  <AddressTaxStep
                    data={addressTax}
                    country={country}
                    taxOptions={tax.data}
                    errors={errors}
                    loading={busy}
                    onChange={handleAddressTaxChange}
                  />
                )}
              </>
            )}
            {/* Step 4 - Banking and Confirmation */}
            {currentStep === 4 && (
              <>
                {/* Select Initial Bank Country */}
                {!banking.bankCountryCode && (
                  <div className="business-setup-card">
                    <BusinessSelector
                      id="migration-bank-country"
                      label="Bank country"
                      value={banking.bankCountryCode}
                      options={countries}
                      placeholder="Select bank country"
                      searchPlaceholder="Search country"
                      error={errors.bankCountryCode}
                      disabled={busy}
                      onChange={handleBankCountryChange}
                    />
                  </div>
                )}
                {bank.loading && (
                  <p className="legacy-migration-notice">
                    Loading banking options...
                  </p>
                )}
                {bank.error && (
                  <MigrationOptionsError
                    error={bank.error}
                    onRetry={bank.retry}
                  />
                )}
                {/* Review Existing Banking Code */}
                {legacyBankCode && (
                  <section className="business-setup-card">
                    <h3>Review existing banking code</h3>
                    <div className="legacy-migration-code">
                      {legacyBankCode}
                    </div>
                    <p className="legacy-migration-notice">
                      Transfer this code into the appropriate IFSC or SWIFT
                      field, or explicitly remove the old code.
                    </p>
                    <CustomDropdown
                      id="legacy-code-action"
                      label="Banking code action"
                      value={legacyBankCodeAction}
                      options={bankingCodeActions}
                      placeholder="Select an action"
                      error={errors.legacyBankCodeAction}
                      disabled={busy}
                      onChange={(value) => {
                        setLegacyBankCodeAction(value);
                        clearError("legacyBankCodeAction");
                      }}
                    />
                  </section>
                )}
                {/* Banking Information */}
                {bank.data && (
                  <BankingStep
                    data={banking}
                    options={options}
                    bankingOptions={bank.data}
                    savedBank={
                      resetBankDetails
                        ? {
                            hasAccountNumber: false,
                            hasIban: false,
                          }
                        : savedBank
                    }
                    errors={errors}
                    loading={busy}
                    onChange={handleBankingChange}
                    onCountryChange={handleBankCountryChange}
                    onVisibilityChange={handleVisibilityChange}
                  />
                )}
                {/* Existing Signature Visibility */}
                <section className="business-setup-card">
                  <h3>Business signature</h3>
                  <label className="business-visibility-option">
                    <div className="business-visibility-content">
                      <span>Show signature on invoices</span>
                      <small>
                        {details.signature
                          ? "Use your existing saved signature."
                          : "No signature is currently saved."}
                      </small>
                    </div>
                    <input
                      type="checkbox"
                      className="business-switch"
                      checked={banking.showSignatureOnInvoice}
                      onChange={(event) =>
                        handleBankingChange(
                          "showSignatureOnInvoice",
                          event.target.checked
                        )
                      }
                      disabled={
                        busy ||
                        (!details.signature && !banking.showSignatureOnInvoice)
                      }
                    />
                  </label>
                  {errors.showSignatureOnInvoice && (
                    <small className="business-field-error">
                      {errors.showSignatureOnInvoice}
                    </small>
                  )}
                </section>
                {/* Migration Confirmation */}
                <section className="business-setup-card">
                  <h3>Confirm business profile upgrade</h3>
                  <label className="legacy-migration-checkbox">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(event) => setConfirmed(event.target.checked)}
                    />
                    <span>
                      I have reviewed my business, tax and banking information
                      and confirm the selected changes.
                    </span>
                  </label>
                  {!existingTermsAccepted ? (
                    <>
                      {termsAvailable ? (
                        <>
                          <label className="legacy-migration-checkbox">
                            <input
                              type="checkbox"
                              checked={termsAccepted}
                              onChange={(event) =>
                                setAcceptedTermsVersion(
                                  event.target.checked ? termsVersion : ""
                                )
                              }
                            />
                            <span>
                              I accept the latest terms and conditions, version{" "}
                              {termsVersion}.
                            </span>
                          </label>
                          <a
                            className="legacy-migration-terms"
                            href={import.meta.env.VITE_TERMS_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Read Terms and Conditions
                          </a>
                        </>
                      ) : (
                        <p className="legacy-migration-notice">
                          The latest terms and conditions are not currently
                          published. Profile migration is unavailable.
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="legacy-migration-notice">
                      Terms version {termsVersion} already accepted.
                    </p>
                  )}
                </section>
              </>
            )}
          </fieldset>
          {/* Migration Actions */}
          <div className="legacy-migration-actions">
            <button
              type="button"
              className="legacy-migration-secondary-btn"
              onClick={handleCancel}
              disabled={busy}
            >
              Cancel upgrade
            </button>
            {currentStep > 1 && (
              <button
                type="button"
                className="legacy-migration-secondary-btn"
                onClick={handleBack}
                disabled={busy}
              >
                <FiArrowLeft aria-hidden="true" />
                Back
              </button>
            )}
            <button
              type="submit"
              className="legacy-migration-primary-btn"
              disabled={
                busy ||
                (currentStep === 3 && !tax.data) ||
                (currentStep === 4 &&
                  (!bank.data ||
                    !termsAvailable ||
                    !termsAccepted ||
                    !confirmed))
              }
            >
              {saving
                ? "Upgrading..."
                : currentStep === 4
                ? "Complete upgrade"
                : "Continue"}
              {!saving && <FiArrowRight aria-hidden="true" />}
            </button>
          </div>
        </form>
      </section>
      {/* Error Message Modal */}
      <MessageModal
        show={Boolean(error)}
        type="error"
        title="Unable to continue"
        message={error}
        confirmText="Okay"
        onClose={() => setError("")}
        onConfirm={() => setError("")}
      />
    </>
  );
}
// Load Country-Specific Options
function useMigrationCountryOptions(token, countryCode, type) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    if (!countryCode) {
      setData(null);
      setError("");
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    async function loadOptions() {
      setLoading(true);
      setError("");
      setData(null);
      try {
        const response = await getBusinessOptions(
          token,
          { countryCode },
          controller.signal
        );
        if (controller.signal.aborted) return;
        const result = response.data.data?.[type];
        if (!response.data.status || result?.countryCode !== countryCode) {
          throw new Error("Invalid country configuration");
        }
        setData(result);
      } catch (error) {
        if (controller.signal.aborted) return;
        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load country options"
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadOptions();
    return () => controller.abort();
  }, [token, countryCode, type, reloadKey]);
  return {
    data: data?.countryCode === countryCode ? data : null,
    loading,
    error,
    retry: () => setReloadKey((previous) => previous + 1),
  };
}
// Migration Options Error
function MigrationOptionsError({ error, onRetry }) {
  return (
    <>
      <div className="business-profile-error" role="alert">
        <p>{error}</p>
        <button
          type="button"
          className="legacy-migration-secondary-btn"
          onClick={onRetry}
        >
          Try Again
        </button>
      </div>
    </>
  );
}
// Migration Business Information Fields
function MigrationBusinessFields({
  data,
  options,
  errors,
  disabled,
  onChange,
}) {
  // Business Fields
  const fields = [
    ["businessName", "Business name", "text"],
    ["ownerName", "Owner name", "text"],
    ["phone", "Phone number", "tel"],
    ["email", "Email address", "email"],
    ["website", "Website", "text"],
  ];
  // Phone Country Options
  const countries = [
    { value: "", label: "Not specified" },
    ...options.countries.map((country) => ({
      value: country.code,
      label: country.name,
    })),
  ];
  // Document Label Options
  const documentLabels = options.setupDocumentLabels || [];
  const documentOptions = documentLabels.map((label) => ({
    value: label,
    label,
  }));
  // Preserve Unsupported Legacy Document Label for Review
  if (data.documentLabel && !documentLabels.includes(data.documentLabel)) {
    documentOptions.unshift({
      value: data.documentLabel,
      label: `${data.documentLabel} — review required`,
      disabled: true,
    });
  }
  // Frontend UI
  return (
    <>
      <section className="business-setup-card">
        <h3>Business information</h3>
        <div className="business-setup-fields">
          {/* Business Information Fields */}
          {fields.map(([name, label, type]) => (
            <div key={name} className="business-setup-field">
              <label htmlFor={`migration-${name}`}>{label}</label>
              <input
                id={`migration-${name}`}
                type={type}
                className={`business-setup-input ${
                  errors[name] ? "invalid" : ""
                }`}
                value={data[name] || ""}
                onChange={(event) => onChange(name, event.target.value)}
                disabled={disabled}
                aria-invalid={Boolean(errors[name])}
              />
              {errors[name] && (
                <small className="business-field-error">{errors[name]}</small>
              )}
            </div>
          ))}
          {/* Phone Country */}
          <CustomDropdown
            id="migration-phone-country"
            label="Phone country"
            value={data.phoneCountryCode || ""}
            options={countries}
            placeholder="Select country"
            error={errors.phoneCountryCode}
            disabled={disabled}
            onChange={(value) => onChange("phoneCountryCode", value)}
          />
          {/* Document Label */}
          <CustomDropdown
            id="migration-document-label"
            label="Document label"
            value={data.documentLabel || ""}
            options={documentOptions}
            placeholder="Select document label"
            error={errors.documentLabel}
            disabled={disabled}
            onChange={(value) => onChange("documentLabel", value)}
          />
        </div>
        <p className="legacy-migration-notice">
          Your existing business logo and signature will be preserved during
          migration.
        </p>
      </section>
    </>
  );
}
export default LegacyBusinessMigration;
