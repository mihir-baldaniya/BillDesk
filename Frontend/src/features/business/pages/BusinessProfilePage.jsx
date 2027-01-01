// Imports
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { FiEdit2, FiCheck, FiBriefcase } from "react-icons/fi";
import axios from "axios";
import { useReducedMotion } from "motion/react";
import Lenis from "lenis";
// Global Confirmation
import { useConfirm } from "../../../app/providers/ConfirmProvider";
import MessageModal from "../../../shared/components/MessageModal";
// Business Components
import BusinessConfigurationStep from "../components/steps/BusinessConfigurationStep";
import BusinessInformationStep from "../components/steps/BusinessInformationStep";
import AddressTaxStep from "../components/steps/AddressTaxStep";
import BankingStep from "../components/steps/BankingStep";
import SignatureUploader from "../components/SignatureUploader";
import BusinessInvoicePreferences from "../components/BusinessInvoicePreferences";
import LegacyBusinessMigration from "../components/LegacyBusinessMigration";
import DisplayCurrencySelector from "../components/DisplayCurrencySelector";
// Business Hooks
import useBusinessImageRefresh from "../hooks/useBusinessImageRefresh";
// API Services
import {
  getBusinessOptions,
  getBusinessDetails,
  updateBusinessDetails,
} from "../services/businessApi";
// Business Utilities
import {
  createBusinessConfiguration,
  createBusinessInformation,
  createAddressTax,
  createBankingInformation,
  createSavedBankInfo,
  applyCountryDefaults,
  updateBusinessConfiguration,
} from "../utils/businessDefaults";
// Validation
import {
  validateBusinessConfiguration,
  validateBusinessInformation,
  validateBusinessLogo,
} from "../utils/businessValidation";
import { validateAddressTax } from "../utils/taxValidation";
import { validateBankingInformation } from "../utils/bankingValidation";
// Styles
import "lenis/dist/lenis.css";
import "../styles/BusinessSetupLayout.css";
import "../styles/BusinessSetupPage.css";
import "../styles/BusinessSetupSteps.css";
import "../styles/BusinessProfilePage.css";
// Business Profile Sections
const profileSections = [
  {
    key: "business",
    title: "Business information",
    fields: [
      ["businessName", "Business name"],
      ["ownerName", "Owner name"],
      ["phone", "Phone number"],
      ["email", "Business email"],
      ["website", "Website"],
      ["documentLabel", "Document label"],
      ["customLabel", "Custom label"],
    ],
  },
  {
    key: "configuration",
    title: "Business configuration",
    fields: [
      ["countryCode", "Country"],
      ["businessType", "Business type"],
      ["defaultCurrency", "Default currency"],
      ["appLanguage", "Application language"],
      ["invoiceLanguage", "Invoice language"],
      ["locale", "Regional locale"],
      ["dateFormat", "Date format"],
      ["invoicePaperSize", "Paper size"],
    ],
  },
  {
    key: "address",
    title: "Address and tax information",
    fields: [
      ["address", "Address"],
      ["addressLine2", "Address line 2"],
      ["city", "City"],
      ["state", "State"],
      ["postalCode", "Postal code"],
      ["taxType", "Tax type"],
      ["taxLabel", "Tax identification"],
      ["taxNumber", "Tax number"],
      ["taxRegistrationStatus", "Registration status"],
      ["defaultTaxMode", "Default tax mode"],
      ["defaultTaxPricing", "Tax pricing"],
    ],
  },
  {
    key: "banking",
    title: "Banking information",
    fields: [
      ["bankCountryCode", "Bank country"],
      ["accountHolderName", "Account holder"],
      ["bankName", "Bank name"],
      ["branchName", "Branch name"],
      ["accountType", "Account type"],
      ["accountNumber", "Account number"],
      ["ifscCode", "IFSC code"],
      ["swiftCode", "SWIFT / BIC code"],
      ["ifscSwiftCode", "IFSC / SWIFT code"],
      ["iban", "IBAN"],
      ["routingNumber", "Routing number"],
      ["sortCode", "Sort code"],
      ["bsbCode", "BSB code"],
      ["institutionNumber", "Institution number"],
      ["transitNumber", "Transit number"],
      ["upiId", "UPI ID"],
      ["paymentInstructions", "Payment instructions"],
    ],
  },
];
// Step-by-Step Profile Editing
const profileWizardSteps = [
  { key: "configuration", title: "Business configuration" },
  { key: "business", title: "Business information" },
  { key: "address", title: "Address and tax information" },
  { key: "banking", title: "Banking information" },
  { key: "signature", title: "Business signature" },
];
function BusinessProfilePage() {
  const { user, token, refreshBusinessStatus } = useOutletContext();
  const reduceMotion = useReducedMotion();
  // Profile Information
  const [details, setDetails] = useState(null);
  const [options, setOptions] = useState(null);
  // Page States
  const [loading, setLoading] = useState(true);
  const [editingSection, setEditingSection] = useState("");
  const [wizardStep, setWizardStep] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Response Messages
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // Smooth Page Scrolling
  const canSmoothScroll =
    Boolean(details && options) &&
    !loading &&
    !error &&
    !notice &&
    !editingSection &&
    wizardStep === null &&
    details?.isLegacyProfile !== true;
  useEffect(() => {
    if (reduceMotion || !canSmoothScroll) return;
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      lerp: 0.075,
      wheelMultiplier: 0.7,
      syncTouch: false,
      prevent: (node) =>
        document.body.classList.contains("modal-open") ||
        Boolean(
          node.closest?.(
            ".modal, [data-lenis-prevent], textarea, select, [role='listbox']",
          ),
        ),
    });
    return () => lenis.destroy();
  }, [reduceMotion, canSmoothScroll]);
  // Load Business Profile
  useEffect(() => {
    const controller = new AbortController();
    async function loadProfile() {
      setLoading(true);
      setError("");
      try {
        const [detailsResponse, optionsResponse] = await Promise.all([
          getBusinessDetails(token, false, controller.signal),
          getBusinessOptions(token, {}, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        if (!detailsResponse.data.status || !optionsResponse.data.status) {
          throw new Error("Unable to load business profile");
        }
        setDetails(detailsResponse.data.data);
        setOptions(optionsResponse.data.data);
      } catch (error) {
        if (controller.signal.aborted || axios.isCancel(error)) return;
        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load business profile",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
    loadProfile();
    return () => controller.abort();
  }, [token, reloadKey]);
  // Refresh Business Images
  useBusinessImageRefresh({
    token,
    loading,
    reloadKey,
    setDetails,
  });
  // Edit Profile Section
  function handleEdit(section) {
    setEditingSection(section);
    setNotice("");
  }
  // Cancel Editing
  function handleCancel() {
    setEditingSection("");
  }
  // Refresh Profile After Update
  function handleSaved(message) {
    setEditingSection("");
    setNotice(message || "Business profile updated successfully");
    setReloadKey((previous) => previous + 1);
    refreshBusinessStatus?.().catch(() => {});
  }
  // Edit All Business Information
  function handleStartWizard() {
    if (editingSection) return;
    setNotice("");
    setWizardStep(0);
  }
  function handleCloseWizard() {
    setWizardStep(null);
  }
  function handleWizardBack() {
    setWizardStep((previous) => Math.max(previous - 1, 0));
  }
  function handleWizardSaved(message, changed = true) {
    if (wizardStep === profileWizardSteps.length - 1) {
      setWizardStep(null);
      setNotice(message || "Business profile review completed successfully");
    } else {
      setWizardStep((previous) => previous + 1);
    }
    if (changed) {
      setLoading(true);
      setReloadKey((previous) => previous + 1);
      refreshBusinessStatus?.().catch(() => {});
    }
  }
  // Loading State
  if (loading) {
    return (
      <>
        <div className="auth-status">Loading business profile...</div>
      </>
    );
  }
  // Loading Error
  if (error || !details || !options) {
    return (
      <>
        <div className="auth-status">
          <p>{error || "Business profile not found"}</p>
          <button
            type="button"
            onClick={() => setReloadKey((previous) => previous + 1)}
          >
            Try Again
          </button>
        </div>
      </>
    );
  }
  // Profile Permissions
  const isLegacyProfile = details.isLegacyProfile === true;
  const termsAccepted =
    details.termsAccepted === true &&
    details.termsVersion === options.termsVersion;
  const canEdit =
    !isLegacyProfile &&
    details.setupStatus === "completed" &&
    termsAccepted;
  // Step-by-Step Profile Editor
  if (wizardStep !== null && canEdit) {
    const step = profileWizardSteps[wizardStep];
    const lastStep = wizardStep === profileWizardSteps.length - 1;
    return (
      <>
        <main className="business-profile-page">
          <div className="business-profile-container">
            <header className="business-profile-heading">
              <h1>Edit all information</h1>
              <p>
                Changes are saved at each step. Cancelling discards only
                unsaved changes in the current step.
              </p>
            </header>
            <section className="business-profile-card">
              <div className="business-profile-section-header">
                <h3>{step.title}</h3>
                <span className="business-field-hint">
                  Step {wizardStep + 1} of {profileWizardSteps.length}
                </span>
              </div>
              <BusinessProfileEditor
                key={step.key}
                section={step.key}
                details={details}
                options={options}
                token={token}
                onCancel={handleCloseWizard}
                onSaved={handleWizardSaved}
                onBack={wizardStep > 0 ? handleWizardBack : undefined}
                wizardSaveText={
                  lastStep ? "Save and finish" : "Save and continue"
                }
              />
            </section>
          </div>
        </main>
      </>
    );
  }
  // Frontend UI
  return (
    <>
      <main className="business-profile-page">
        <div className="business-profile-container">
          {/* Page Heading */}
          <header className="business-profile-heading">
            <h1>My business profile</h1>
            <p>Manage your business information and billing preferences.</p>
            {canEdit && (
              <button
                type="button"
                className="business-profile-edit-btn"
                disabled={Boolean(editingSection)}
                onClick={handleStartWizard}
              >
                <FiEdit2 aria-hidden="true" />
                Edit all information
              </button>
            )}
          </header>
          {/* Legacy Profile Migration */}
          {isLegacyProfile && (
            <LegacyBusinessMigration
              details={details}
              options={options}
              token={token}
              onSaved={handleSaved}
            />
          )}
          {/* Terms Notice */}
          {!termsAccepted && (
            <div className="business-profile-warning">
              Please accept the latest published terms and conditions before
              updating your profile.
            </div>
          )}
          {/* Business Profile Header */}
          <section className="business-profile-card">
            <div className="business-profile-header">
              <div className="business-profile-avatar">
                <ProfileImage
                  imageUrl={details.businessLogo}
                  alt="Business logo"
                  fallback={<FiBriefcase />}
                />
              </div>
              <div className="business-profile-identity">
                <h2>{details.businessName}</h2>
                <p>{user?.name}</p>
                <p>{user?.email}</p>
                {details.setupStatus === "completed" && (
                  <span className="business-profile-status">
                    <FiCheck aria-hidden="true" />
                    Setup completed
                  </span>
                )}
              </div>
            </div>
          </section>
          {/* Currency Preferences */}
          <DisplayCurrencySelector
            details={details}
            options={options}
            token={token}
            canEdit={canEdit}
            disabled={Boolean(editingSection)}
            onSaved={handleSaved}
          />
          {/* Profile Sections */}
          {profileSections.map((section) => (
            <section key={section.key} className="business-profile-card">
              <div className="business-profile-section-header">
                <h3>{section.title}</h3>
                {canEdit && (
                  <button
                    type="button"
                    className="business-profile-edit-btn"
                    disabled={Boolean(editingSection)}
                    onClick={() => handleEdit(section.key)}
                  >
                    <FiEdit2 aria-hidden="true" />
                    Edit
                  </button>
                )}
              </div>
              {editingSection === section.key ? (
                <BusinessProfileEditor
                  section={section.key}
                  details={details}
                  options={options}
                  token={token}
                  onCancel={handleCancel}
                  onSaved={handleSaved}
                />
              ) : (
                <>
                  <div className="business-profile-grid">
                    {section.fields.map(([name, label]) => {
                      if (
                        name === "customLabel" &&
                        details.documentLabel !== "Custom"
                      ) {
                        return null;
                      }
                      if (section.key === "banking" && !details[name]) {
                        return null;
                      }
                      return (
                        <ProfileField
                          key={name}
                          label={label}
                          value={getDisplayValue(name, details, options)}
                        />
                      );
                    })}
                  </div>
                  {section.key === "banking" && (
                    <>
                      {![details.bankName, details.accountNumber,
                        details.iban, details.upiId,
                        details.paymentInstructions].some(Boolean) && (
                        <p className="business-profile-empty">
                          No payment information added.
                        </p>
                      )}
                      <div className="business-profile-visibility">
                        <ProfileField
                          label="Show bank details on invoice"
                          value={getVisibilityValue(
                            details.paymentVisibility,
                            "showBankDetails",
                          )}
                        />
                        <ProfileField
                          label="Show UPI ID on invoice"
                          value={getVisibilityValue(
                            details.paymentVisibility,
                            "showUpiId",
                          )}
                        />
                        <ProfileField
                          label="Show payment instructions"
                          value={getVisibilityValue(
                            details.paymentVisibility,
                            "showPaymentInstructions",
                          )}
                        />
                      </div>
                    </>
                  )}
                </>
              )}
            </section>
          ))}
          {/* Invoice Preferences */}
          <BusinessInvoicePreferences
            token={token}
            editing={editingSection === "invoice"}
            disabled={
              Boolean(editingSection) && editingSection !== "invoice"
            }
            canEdit={canEdit}
            onEdit={() => handleEdit("invoice")}
            onCancel={handleCancel}
            onSaved={handleSaved}
          />
          {/* Business Signature */}
          <section className="business-profile-card">
            <div className="business-profile-section-header">
              <h3>Business signature</h3>
              {canEdit && (
                <button
                  type="button"
                  className="business-profile-edit-btn"
                  disabled={Boolean(editingSection)}
                  onClick={() => handleEdit("signature")}
                >
                  <FiEdit2 aria-hidden="true" />
                  Edit
                </button>
              )}
            </div>
            {editingSection === "signature" ? (
              <BusinessProfileEditor
                section="signature"
                details={details}
                options={options}
                token={token}
                onCancel={handleCancel}
                onSaved={handleSaved}
              />
            ) : (
              <>
                <div className="business-profile-signature">
                  <ProfileImage
                    imageUrl={details.signature}
                    alt="Business signature"
                    fallback="Signature not uploaded"
                  />
                </div>
                <ProfileField
                  label="Show signature on invoice"
                  value={
                    (details.showSignatureOnInvoice ??
                    Boolean(details.signature))
                      ? "Enabled"
                      : "Disabled"
                  }
                />
              </>
            )}
          </section>
        </div>
      </main>
      {/* Success Message */}
      <MessageModal
        show={Boolean(notice)}
        type="success"
        title="Saved successfully"
        message={notice}
        confirmText="Done"
        onClose={() => setNotice("")}
      />
    </>
  );
}
// Prepare Display Values
function getDisplayValue(name, details, options) {
  const value = details[name];
  const optionLists = {
    countryCode: options.countries,
    bankCountryCode: options.countries,
    businessType: options.businessTypes,
    defaultCurrency: options.currencies,
    appLanguage: options.appLanguages,
    invoiceLanguage: options.languages,
  };
  const selected = optionLists[name]?.find(
    (item) => item.code === value || item.key === value,
  );
  return selected?.name || value || "";
}
// Prepare Payment Visibility
function getVisibilityValue(visibility, field) {
  if (!visibility) return "Previous default";
  return visibility[field] ? "Enabled" : "Disabled";
}
// Profile Field
function ProfileField({ label, value }) {
  return (
    <>
      <div className="business-profile-field">
        <span>{label}</span>
        <p>{value || "Not provided"}</p>
      </div>
    </>
  );
}
// Business Image
function ProfileImage({ imageUrl, alt, fallback }) {
  const [failedImage, setFailedImage] = useState("");
  return (
    <>
      {imageUrl && failedImage !== imageUrl ? (
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailedImage(imageUrl)}
        />
      ) : (
        <span>{fallback}</span>
      )}
    </>
  );
}
// Prepare Editable Section Data
function createSectionData(section, details, options) {
  switch (section) {
    case "configuration":
      return createBusinessConfiguration(options, details);
    case "business":
      return createBusinessInformation(options, details);
    case "address":
      return createAddressTax({}, details);
    case "banking":
      return createBankingInformation({}, details);
    default:
      return {
        showSignatureOnInvoice:
          details.showSignatureOnInvoice ?? Boolean(details.signature),
      };
  }
}
// Business Profile Editor
function BusinessProfileEditor({
  section,
  details,
  options,
  token,
  onCancel,
  onSaved,
  onBack,
  wizardSaveText = "",
}) {
  const confirm = useConfirm();
  // Editable Information
  const [data, setData] = useState(() =>
    createSectionData(section, details, options),
  );
  const [initialData] = useState(data);
  // Image States
  const [logoFile, setLogoFile] = useState(null);
  const [signatureFile, setSignatureFile] = useState(null);
  const [processingSignature, setProcessingSignature] = useState(false);
  // Banking Information
  const [savedBank] = useState(() => createSavedBankInfo(details));
  const [resetBankDetails, setResetBankDetails] = useState(false);
  const [confirmingCountry, setConfirmingCountry] = useState(false);
  // Regional Options
  const [regionalOptions, setRegionalOptions] = useState(null);
  const [loadingRegional, setLoadingRegional] = useState(false);
  const [regionalError, setRegionalError] = useState("");
  const [regionalReloadKey, setRegionalReloadKey] = useState(0);
  // Request States
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [confirmingNavigation, setConfirmingNavigation] = useState(false);
  const busy =
    saving || processingSignature || confirmingCountry || confirmingNavigation;
  const wizardMode = Boolean(wizardSaveText);
  const wizardDirty =
    wizardMode &&
    (Boolean(logoFile || signatureFile) ||
      resetBankDetails ||
      JSON.stringify(data) !== JSON.stringify(initialData));
  const regionalType =
    section === "address"
      ? "taxOptions"
      : section === "banking"
        ? "bankingOptions"
        : "";
  const regionalCountry =
    section === "banking"
      ? data.bankCountryCode || details.countryCode
      : details.countryCode;
  const country = options.countries.find(
    (item) => item.code === details.countryCode,
  );
  const validRegionalOptions =
    regionalOptions?.countryCode === regionalCountry
      ? regionalOptions
      : null;
  // Load Country-Specific Options
  useEffect(() => {
    if (!regionalType || !regionalCountry) return;
    const controller = new AbortController();
    async function loadRegionalOptions() {
      setLoadingRegional(true);
      setRegionalOptions(null);
      setRegionalError("");
      try {
        const response = await getBusinessOptions(
          token,
          { countryCode: regionalCountry },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const result = response.data.data?.[regionalType];
        if (
          !response.data.status ||
          !result ||
          result.countryCode !== regionalCountry
        ) {
          throw new Error("Invalid country configuration");
        }
        setRegionalOptions(result);
      } catch (error) {
        if (controller.signal.aborted || axios.isCancel(error)) return;
        setRegionalError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load country options",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingRegional(false);
        }
      }
    }
    loadRegionalOptions();
    return () => controller.abort();
  }, [token, regionalType, regionalCountry, regionalReloadKey]);
  // Clear Field Error
  function clearFieldError(name) {
    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
    setError("");
  }
  // Update Profile Field
  function handleChange(name, value) {
    setData((previous) => {
      if (section === "configuration") {
        return updateBusinessConfiguration(previous, name, value);
      }
      const result = {
        ...previous,
        [name]: value,
      };
      if (
        section === "address" &&
        name === "taxIdType" &&
        previous.taxIdType !== value
      ) {
        const identifier = validRegionalOptions?.taxIdTypes.find(
          (item) => item.key === value,
        );
        result.taxLabel =
          value === "custom" ? "" : identifier?.name || "";
      }
      return result;
    });
    clearFieldError(name);
  }
  // Change Business Country
  function handleCountryChange(countryCode) {
    const selected = options.countries.find(
      (item) => item.code === countryCode,
    );
    if (!selected || data.countryCode === countryCode) return;
    setData((previous) =>
      applyCountryDefaults(previous, selected, options),
    );
    setErrors({});
    setError("");
  }
  // Confirm Bank Country Change
  async function handleBankCountryChange(countryCode) {
    if (busy || countryCode === regionalCountry) return;
    const selected = options.countries.find(
      (item) => item.code === countryCode,
    );
    if (!selected) return;
    setConfirmingCountry(true);
    try {
      const confirmed = await confirm({
        type: "warning",
        title: "Change bank country?",
        message:
          "Changing the bank country will clear existing banking details when saved. Are you sure you want to continue?",
        confirmText: "Yes, continue",
        cancelText: "Cancel",
      });
      if (!confirmed) return;
      setResetBankDetails(true);
      setRegionalOptions(null);
      setData(createBankingInformation({ countryCode }, {}));
      setErrors({});
      setError("");
    } finally {
      setConfirmingCountry(false);
    }
  }
  // Update Payment Visibility
  function handleVisibilityChange(name, value) {
    setData((previous) => ({
      ...previous,
      paymentVisibility: {
        ...previous.paymentVisibility,
        [name]: value,
      },
    }));
    clearFieldError(`paymentVisibility.${name}`);
  }
  // Select Business Logo
  function handleLogoChange(file) {
    const message = validateBusinessLogo(file);
    if (message) {
      setErrors((previous) => ({
        ...previous,
        businessLogo: message,
      }));
      return;
    }
    setLogoFile(file);
    clearFieldError("businessLogo");
  }
  // Select Business Signature
  function handleSignatureChange(file) {
    setSignatureFile(file);
    clearFieldError("signature");
  }
  // Prepare Validated Profile Information
  function prepareUpdate() {
    if (section === "configuration") {
      const validation = validateBusinessConfiguration(data, options);
      return {
        ...validation,
        data,
      };
    }
    if (section === "business") {
      const validation = validateBusinessInformation(data, options);
      const message = validateBusinessLogo(logoFile);
      if (message) {
        return {
          status: false,
          errors: {
            ...validation.errors,
            businessLogo: message,
          },
        };
      }
      return {
        ...validation,
        data: Object.fromEntries(
          Object.entries(data).map(([name, value]) => [
            name,
            typeof value === "string" ? value.trim() : value,
          ]),
        ),
      };
    }
    if (section === "address") {
      return validateAddressTax(
        data,
        details.countryCode,
        validRegionalOptions,
      );
    }
    if (section === "banking") {
      return validateBankingInformation(
        {
          ...data,
          bankCountryCode: regionalCountry,
          showSignatureOnInvoice:
            details.showSignatureOnInvoice ?? Boolean(details.signature),
        },
        validRegionalOptions,
        savedBank,
        resetBankDetails,
      );
    }
    // Validate Signature
    if (
      data.showSignatureOnInvoice &&
      !signatureFile &&
      !details.signature
    ) {
      return {
        status: false,
        errors: {
          signature: "Please upload a signature",
        },
      };
    }
    if (
      signatureFile &&
      (
        signatureFile.size === 0 ||
        signatureFile.size >= 500000 ||
        !["image/webp", "image/png"].includes(signatureFile.type)
      )
    ) {
      return {
        status: false,
        errors: {
          signature: "Invalid optimized signature image",
        },
      };
    }
    return {
      status: true,
      errors: {},
      data: {
        showSignatureOnInvoice: data.showSignatureOnInvoice,
      },
    };
  }
  // Navigate Without Saving the Current Step
  async function handleWizardNavigation(action) {
    if (busy) return;
    if (wizardDirty) {
      setConfirmingNavigation(true);
      try {
        const accepted = await confirm({
          type: "warning",
          title: "Discard unsaved changes?",
          message: "Previously saved steps will remain unchanged.",
          confirmText: "Discard changes",
          cancelText: "Continue editing",
        });
        if (!accepted) return;
      } finally {
        setConfirmingNavigation(false);
      }
    }
    action();
  }
  // Save Business Profile
  async function handleSave(event) {
    event.preventDefault();
    if (busy) return;
    if (wizardMode && !wizardDirty) {
      onSaved("", false);
      return;
    }
    if (regionalType && !validRegionalOptions) {
      setError("Please load the country options first");
      return;
    }
    setError("");
    setErrors({});
    const validation = prepareUpdate();
    setErrors(validation.errors || {});
    if (!validation.status) return;
    let requestData = { ...validation.data };
    // Preserve Signature During Bank Update
    if (section === "banking") {
      delete requestData.showSignatureOnInvoice;
    }
    // Prepare Image Upload
    if (logoFile || signatureFile) {
      const formData = new FormData();
      Object.entries(requestData).forEach(([name, value]) => {
        formData.append(
          name,
          typeof value === "object" && value !== null
            ? JSON.stringify(value)
            : String(value ?? ""),
        );
      });
      if (logoFile) {
        formData.append("businessLogo", logoFile);
      }
      if (signatureFile) {
        formData.append("signature", signatureFile);
      }
      requestData = formData;
    }
    setSaving(true);
    try {
      const response = await updateBusinessDetails(requestData, token);
      if (!response.data.status) {
        setError(
          response.data.message || "Unable to update business profile",
        );
        return;
      }
      onSaved(
        response.data.message || "Business profile updated successfully",
      );
    } catch (error) {
      setErrors(error.response?.data?.errors || {});
      setError(
        error.response?.data?.message ||
          "Unable to update business profile",
      );
    } finally {
      setSaving(false);
    }
  }
  // Frontend UI
  return (
    <>
      <form className="business-profile-editor" onSubmit={handleSave}>
        <fieldset disabled={busy}>
          {/* Business Configuration */}
          {section === "configuration" && (
            <BusinessConfigurationStep
              data={data}
              options={options}
              errors={errors}
              loading={busy}
              onChange={handleChange}
              onCountryChange={handleCountryChange}
            />
          )}
          {/* Business Information */}
          {section === "business" && (
            <BusinessInformationStep
              data={data}
              options={options}
              errors={errors}
              loading={busy}
              logoFile={logoFile}
              savedLogo={details.businessLogo}
              onChange={handleChange}
              onLogoChange={handleLogoChange}
            />
          )}
          {/* Regional Options Loading */}
          {regionalType && loadingRegional && (
            <p className="business-profile-empty">
              Loading country options...
            </p>
          )}
          {/* Regional Options Error */}
          {regionalType && regionalError && (
            <div className="business-profile-error">
              <p>{regionalError}</p>
              <button
                type="button"
                className="business-profile-edit-btn"
                onClick={() =>
                  setRegionalReloadKey((previous) => previous + 1)
                }
              >
                Try Again
              </button>
            </div>
          )}
          {/* Address and Tax Information */}
          {section === "address" && validRegionalOptions && (
            <AddressTaxStep
              data={data}
              country={country}
              taxOptions={validRegionalOptions}
              errors={errors}
              loading={busy}
              onChange={handleChange}
            />
          )}
          {/* Banking Information */}
          {section === "banking" && validRegionalOptions && (
            <BankingStep
              data={{
                ...data,
                bankCountryCode: regionalCountry,
              }}
              options={options}
              bankingOptions={validRegionalOptions}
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
              onChange={handleChange}
              onCountryChange={handleBankCountryChange}
              onVisibilityChange={handleVisibilityChange}
            />
          )}
          {/* Business Signature */}
          {section === "signature" && (
            <SignatureUploader
              signatureFile={signatureFile}
              savedSignature={details.signature}
              showSignature={data.showSignatureOnInvoice}
              loading={saving}
              error={errors.signature}
              visibilityError={errors.showSignatureOnInvoice}
              onChange={handleSignatureChange}
              onVisibilityChange={(value) =>
                handleChange("showSignatureOnInvoice", value)
              }
              onProcessingChange={setProcessingSignature}
            />
          )}
        </fieldset>
        {/* Editor Actions */}
        <div className="business-profile-actions">
          <button
            type="button"
            className="business-profile-cancel-btn"
            onClick={
              wizardMode ? () => handleWizardNavigation(onCancel) : onCancel
            }
            disabled={busy}
          >
            Cancel
          </button>
          {onBack && (
            <button
              type="button"
              className="business-profile-cancel-btn"
              onClick={() => handleWizardNavigation(onBack)}
              disabled={busy}
            >
              Back
            </button>
          )}
          <button
            type="submit"
            className="business-profile-save-btn"
            disabled={
              busy ||
              Boolean(
                (!wizardMode || wizardDirty) &&
                regionalType &&
                (loadingRegional || !validRegionalOptions),
              )
            }
          >
            <FiCheck aria-hidden="true" />
            {saving
              ? "Saving..."
              : processingSignature
                ? "Processing image..."
                : wizardMode
                  ? wizardDirty
                    ? wizardSaveText
                    : wizardSaveText === "Save and finish"
                      ? "Finish"
                      : "Continue"
                  : "Save"}
          </button>
        </div>
      </form>
      {/* API Error Message */}
      <MessageModal
        show={Boolean(error)}
        type="error"
        title="Unable to save"
        message={error}
        confirmText="Got it"
        onClose={() => setError("")}
      />
    </>
  );
}
export default BusinessProfilePage;
