// Imports
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { FiEdit2, FiCheck, FiBriefcase } from "react-icons/fi";
import axios from "axios";

// Business Components
import BusinessConfigurationStep from "../components/steps/BusinessConfigurationStep";
import BusinessInformationStep from "../components/steps/BusinessInformationStep";
import AddressTaxStep from "../components/steps/AddressTaxStep";
import BankingStep from "../components/steps/BankingStep";
import SignatureUploader from "../components/SignatureUploader";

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
import "../styles/BusinessProfilePage.css";
import "../styles/BusinessSetupSteps.css";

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

function BusinessProfilePage() {
  const { user, token, refreshBusinessStatus } = useOutletContext();

  // Profile Information
  const [details, setDetails] = useState(null);
  const [options, setOptions] = useState(null);

  // Page States
  const [loading, setLoading] = useState(true);
  const [editingSection, setEditingSection] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Response Messages
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load Business Profile and Options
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
        if (controller.signal.aborted || axios.isCancel(error)) {
          return;
        }

        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load business profile"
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

  // Edit Selected Profile Section
  function handleEdit(section) {
    setEditingSection(section);
    setNotice("");
  }

  // Cancel Profile Editing
  function handleCancel() {
    setEditingSection("");
  }

  // Refresh Profile After Successful Update
  function handleSaved(message) {
    setEditingSection("");
    setNotice(message);

    setReloadKey((previous) => previous + 1);

    refreshBusinessStatus?.().catch(() => {});
  }

  // Loading State
  if (loading) {
    return (
      <>
        <div className="auth-status">Loading business profile...</div>
      </>
    );
  }

  // Profile Loading Error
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

  const isLegacyProfile = details.isLegacyProfile === true;

  const termsAccepted =
    details.termsAccepted === true &&
    details.termsVersion === options.termsVersion;

  const canEdit =
    !isLegacyProfile && details.setupStatus === "completed" && termsAccepted;

  // Frontend UI
  return (
    <>
      <main className="business-profile-page">
        <div className="business-profile-container">
          {/* Page Heading */}
          <header className="business-profile-heading">
            <h1>My business profile</h1>

            <p>Manage your business information and billing preferences.</p>
          </header>

          {/* Success Message */}
          {notice && (
            <div className="business-profile-notice" role="status">
              <FiCheck aria-hidden="true" />
              {notice}
            </div>
          )}

          {/* Legacy Profile Notice */}
          {isLegacyProfile && (
            <div className="business-profile-warning">
              This profile uses the previous business setup format. Profile
              editing requires migration to the new format.
            </div>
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

          {/* Business Profile Sections */}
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
                <>
                  <BusinessProfileEditor
                    section={section.key}
                    details={details}
                    options={options}
                    token={token}
                    onCancel={handleCancel}
                    onSaved={handleSaved}
                  />
                </>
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
                      {![
                        details.bankName,
                        details.accountNumber,
                        details.iban,
                        details.upiId,
                        details.paymentInstructions,
                      ].some(Boolean) && (
                        <p className="business-profile-empty">
                          No payment information added.
                        </p>
                      )}

                      <div className="business-profile-visibility">
                        <ProfileField
                          label="Show bank details on invoice"
                          value={
                            details.paymentVisibility
                              ? details.paymentVisibility.showBankDetails
                                ? "Enabled"
                                : "Disabled"
                              : "Previous default"
                          }
                        />

                        <ProfileField
                          label="Show UPI ID on invoice"
                          value={
                            details.paymentVisibility
                              ? details.paymentVisibility.showUpiId
                                ? "Enabled"
                                : "Disabled"
                              : "Previous default"
                          }
                        />

                        <ProfileField
                          label="Show payment instructions"
                          value={
                            details.paymentVisibility
                              ? details.paymentVisibility
                                  .showPaymentInstructions
                                ? "Enabled"
                                : "Disabled"
                              : "Previous default"
                          }
                        />
                      </div>
                    </>
                  )}
                </>
              )}
            </section>
          ))}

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
              <>
                <BusinessProfileEditor
                  section="signature"
                  details={details}
                  options={options}
                  token={token}
                  onCancel={handleCancel}
                  onSaved={handleSaved}
                />
              </>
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
                    details.showSignatureOnInvoice ?? Boolean(details.signature)
                      ? "Enabled"
                      : "Disabled"
                  }
                />
              </>
            )}
          </section>

          {/* Invoice Preferences */}
          <section className="business-profile-card">
            <div className="business-profile-section-header">
              <h3>Invoice preferences</h3>
            </div>

            <div className="business-profile-grid">
              <ProfileField
                label="Invoice prefix"
                value={details.invoicePrefix}
              />

              <ProfileField
                label="Invoice template"
                value={details.invoiceTemplate}
              />

              <ProfileField
                label="Document label"
                value={
                  details.documentLabel === "Custom"
                    ? details.customLabel
                    : details.documentLabel
                }
              />

              <ProfileField
                label="Invoice paper size"
                value={details.invoicePaperSize}
              />
            </div>
          </section>
        </div>
      </main>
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
    (item) => item.code === value || item.key === value
  );

  return selected?.name || value || "";
}

// Reusable Profile Field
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

// Display Business Image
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

// Prepare Editable Section Information
function createSectionData(section, details, options) {
  if (section === "configuration") {
    return createBusinessConfiguration(options, details);
  }

  if (section === "business") {
    return createBusinessInformation(options, details);
  }

  if (section === "address") {
    return createAddressTax({}, details);
  }

  if (section === "banking") {
    return createBankingInformation({}, details);
  }

  return {
    showSignatureOnInvoice:
      details.showSignatureOnInvoice ?? Boolean(details.signature),
  };
}

// Business Profile Section Editor
function BusinessProfileEditor({
  section,
  details,
  options,
  token,
  onCancel,
  onSaved,
}) {
  // Editable Information
  const [data, setData] = useState(() =>
    createSectionData(section, details, options)
  );

  // Selected Images
  const [logoFile, setLogoFile] = useState(null);
  const [signatureFile, setSignatureFile] = useState(null);
  const [processingSignature, setProcessingSignature] = useState(false);

  // Banking Information
  const [savedBank] = useState(() => createSavedBankInfo(details));

  const [resetBankDetails, setResetBankDetails] = useState(false);

  // Country Configuration
  const [regionalOptions, setRegionalOptions] = useState(null);

  const [loadingRegional, setLoadingRegional] = useState(false);

  const [regionalError, setRegionalError] = useState("");
  const [regionalReloadKey, setRegionalReloadKey] = useState(0);

  // Request States
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  const busy = saving || processingSignature;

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
    (item) => item.code === details.countryCode
  );

  const validRegionalOptions =
    regionalOptions?.countryCode === regionalCountry ? regionalOptions : null;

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
          controller.signal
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
        if (controller.signal.aborted || axios.isCancel(error)) {
          return;
        }

        setRegionalError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load country options"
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

  // Clear Field Validation Error
  function clearFieldError(name) {
    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setError("");
  }

  // Update Section Field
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
          (item) => item.key === value
        );

        result.taxLabel = value === "custom" ? "" : identifier?.name || "";
      }

      return result;
    });

    clearFieldError(name);
  }

  // Change Business Country
  function handleCountryChange(countryCode) {
    const selected = options.countries.find(
      (item) => item.code === countryCode
    );

    if (!selected || data.countryCode === countryCode) {
      return;
    }

    setData((previous) => applyCountryDefaults(previous, selected, options));

    setErrors({});
    setError("");
  }

  // Change Bank Country
  function handleBankCountryChange(countryCode) {
    if (busy || countryCode === regionalCountry) {
      return;
    }

    const selected = options.countries.find(
      (item) => item.code === countryCode
    );

    if (!selected) return;

    const confirmed = window.confirm(
      "Changing the bank country will clear existing banking details when saved. Continue?"
    );

    if (!confirmed) return;

    setResetBankDetails(true);
    setRegionalOptions(null);

    setData(createBankingInformation({ countryCode }, {}));

    setErrors({});
    setError("");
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

  // Select Optimized Business Logo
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

  // Select Optimized Signature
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
          ])
        ),
      };
    }

    if (section === "address") {
      return validateAddressTax(
        data,
        details.countryCode,
        validRegionalOptions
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
        resetBankDetails
      );
    }

    // Validate Signature Visibility
    if (data.showSignatureOnInvoice && !signatureFile && !details.signature) {
      return {
        status: false,
        errors: {
          signature: "Please upload a signature",
        },
      };
    }

    if (
      signatureFile &&
      (signatureFile.size === 0 ||
        signatureFile.size >= 500000 ||
        !["image/webp", "image/png"].includes(signatureFile.type))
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

  // Save Selected Business Section
  async function handleSave(event) {
    event.preventDefault();

    if (busy) return;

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

    // Prevent Signature Changes During Bank Update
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
            : String(value ?? "")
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
        setError(response.data.message);
        return;
      }

      onSaved(response.data.message || "Business profile updated successfully");
    } catch (error) {
      setErrors(error.response?.data?.errors || {});

      setError(
        error.response?.data?.message || "Unable to update business profile"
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

          {/* Country Configuration Loading */}
          {regionalType && loadingRegional && (
            <p className="business-profile-empty">Loading country options...</p>
          )}

          {/* Country Configuration Error */}
          {regionalType && regionalError && (
            <div className="business-profile-error">
              <p>{regionalError}</p>

              <button
                type="button"
                className="business-profile-edit-btn"
                onClick={() => setRegionalReloadKey((previous) => previous + 1)}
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

        {/* API Error */}
        {error && (
          <div className="business-profile-error" role="alert">
            {error}
          </div>
        )}

        {/* Editor Actions */}
        <div className="business-profile-actions">
          <button
            type="button"
            className="business-profile-cancel-btn"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="business-profile-save-btn"
            disabled={
              busy ||
              Boolean(
                regionalType && (loadingRegional || !validRegionalOptions)
              )
            }
          >
            <FiCheck aria-hidden="true" />

            {saving
              ? "Saving..."
              : processingSignature
              ? "Processing image..."
              : "Save"}
          </button>
        </div>
      </form>
    </>
  );
}

export default BusinessProfilePage;
