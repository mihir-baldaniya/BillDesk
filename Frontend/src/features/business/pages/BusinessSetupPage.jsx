// Imports
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import axios from "axios";

// Components
import BusinessSetupLayout from "../components/BusinessSetupLayout";
import BusinessConfigurationStep from "../components/steps/BusinessConfigurationStep";
import BusinessInformationStep from "../components/steps/BusinessInformationStep";
import AddressTaxStep from "../components/steps/AddressTaxStep";
import BankingStep from "../components/steps/BankingStep";
import SignatureUploader from "../components/SignatureUploader";

import BusinessTerms, { hasPublishedTerms } from "../components/BusinessTerms";

// API Services
import {
  getBusinessOptions,
  getBusinessSetup,
  saveBusinessStep,
  skipBusinessSetup,
  resumeBusinessSetup,
  completeBusinessSetup,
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
import "../styles/BusinessSetupPage.css";

function BusinessSetupPage() {
  const navigate = useNavigate();

  const { token, refreshBusinessStatus } = useOutletContext();

  // Business Options and Setup Progress
  const [options, setOptions] = useState(null);
  const [progress, setProgress] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1 - Business Configuration
  const [configuration, setConfiguration] = useState(
    createBusinessConfiguration()
  );

  // Step 2 - Business Information
  const [information, setInformation] = useState(createBusinessInformation());

  // Business Logo
  const [logoFile, setLogoFile] = useState(null);
  const [savedLogo, setSavedLogo] = useState("");

  // Step 3 - Address and Tax Information
  const [addressTax, setAddressTax] = useState(createAddressTax());

  // Step 4 - Banking Information
  const [banking, setBanking] = useState(createBankingInformation());

  const [savedBank, setSavedBank] = useState(createSavedBankInfo());

  const [resetBankDetails, setResetBankDetails] = useState(false);

  const [bankSaved, setBankSaved] = useState(false);

  // Business Signature
  const [signatureFile, setSignatureFile] = useState(null);
  const [savedSignature, setSavedSignature] = useState("");

  const [processingSignature, setProcessingSignature] = useState(false);

  // Terms and Conditions
  const [acceptedTermsVersion, setAcceptedTermsVersion] = useState("");

  // Country-Based Options
  const [regionalOptions, setRegionalOptions] = useState(null);
  const [loadingRegional, setLoadingRegional] = useState(false);
  const [regionalError, setRegionalError] = useState("");
  const [regionalReloadKey, setRegionalReloadKey] = useState(0);

  // Request and Error States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  // Terms Configuration
  const termsVersion = options?.termsVersion || "";

  const termsAvailable = hasPublishedTerms(termsVersion);

  const termsAccepted = Boolean(
    termsVersion && acceptedTermsVersion === termsVersion
  );

  // Selected Business and Bank Countries
  const countryCode = configuration.countryCode;

  const bankCountryCode = banking.bankCountryCode || countryCode;

  const selectedCountry = options?.countries.find(
    (country) => country.code === countryCode
  );

  // Regional Options Request Configuration
  const regionalType =
    currentStep === 3
      ? "taxOptions"
      : currentStep === 4
      ? "bankingOptions"
      : "";

  const regionalCountry = currentStep === 3 ? countryCode : bankCountryCode;

  const validRegionalOptions =
    regionalOptions?.type === regionalType &&
    regionalOptions?.data?.countryCode === regionalCountry
      ? regionalOptions.data
      : null;

  const setupStatus = progress?.setupStatus;

  const busy = saving || processingSignature;

  // Load Business Options and Saved Setup
  useEffect(() => {
    const controller = new AbortController();

    async function loadSetup() {
      setLoading(true);
      setError("");
      setErrors({});

      try {
        const [optionsResponse, setupResponse] = await Promise.all([
          getBusinessOptions(token, {}, controller.signal),

          getBusinessSetup(token, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        // Validate API Response
        if (!optionsResponse.data.status || !setupResponse.data.status) {
          throw new Error("Unable to load business setup");
        }

        const optionData = optionsResponse.data.data;
        const setupData = setupResponse.data.data;

        const requiredOptions = [
          "countries",
          "currencies",
          "businessTypes",
          "appLanguages",
          "languages",
          "setupDocumentLabels",
        ];

        const validOptions = requiredOptions.every((field) =>
          Array.isArray(optionData?.[field])
        );

        if (!validOptions || !setupData) {
          throw new Error("Invalid business setup information");
        }

        // Restore Setup Progress
        setOptions(optionData);

        setProgress({
          setupStatus: setupData.setupStatus,
          currentStep: setupData.currentStep,
          completedSteps: setupData.completedSteps || [],
          totalSteps: setupData.totalSteps,
          progress: setupData.progress,
          isSetupComplete: setupData.isSetupComplete,
          isSkipped: setupData.isSkipped,
        });

        setCurrentStep(setupData.currentStep || 1);

        // Restore Business Configuration
        setConfiguration(createBusinessConfiguration(optionData, setupData));

        // Restore Business Information
        setInformation(createBusinessInformation(optionData, setupData));

        // Restore Address and Tax Information
        setAddressTax(createAddressTax({}, setupData));

        // Restore Banking Information
        setBanking(createBankingInformation({}, setupData));

        setSavedBank(createSavedBankInfo(setupData));

        setResetBankDetails(false);

        setBankSaved((setupData.completedSteps || []).includes(4));

        // Restore Terms Acceptance
        setAcceptedTermsVersion(
          setupData.termsAccepted === true &&
            setupData.termsVersion === optionData.termsVersion
            ? setupData.termsVersion
            : ""
        );

        // Restore Business Images
        setSavedLogo(setupData.businessLogo || "");
        setSavedSignature(setupData.signature || "");

        setLogoFile(null);
        setSignatureFile(null);
        setProcessingSignature(false);
        setRegionalOptions(null);
      } catch (error) {
        if (controller.signal.aborted || axios.isCancel(error)) {
          return;
        }

        setOptions(null);
        setProgress(null);

        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load business setup"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadSetup();

    return () => controller.abort();
  }, [token, reloadKey]);

  // Load Country-Based Tax and Banking Options
  useEffect(() => {
    if (
      loading ||
      !regionalType ||
      !regionalCountry ||
      ["skipped", "completed"].includes(setupStatus)
    ) {
      return;
    }

    const controller = new AbortController();

    async function loadRegionalOptions() {
      setLoadingRegional(true);
      setRegionalError("");
      setRegionalOptions(null);

      try {
        const response = await getBusinessOptions(
          token,
          {
            countryCode: regionalCountry,
          },
          controller.signal
        );

        if (controller.signal.aborted) return;

        const data = response.data.data?.[regionalType];

        // Validate Country-Based Configuration
        const requiredFields =
          regionalType === "taxOptions"
            ? [
                "taxIdTypes",
                "taxTypes",
                "taxModes",
                "taxPricingOptions",
                "taxRegistrationStatuses",
              ]
            : ["fields", "accountTypes"];

        const validOptions = requiredFields.every((field) =>
          Array.isArray(data?.[field])
        );

        if (
          !response.data.status ||
          !validOptions ||
          data.countryCode !== regionalCountry
        ) {
          throw new Error("Invalid country configuration");
        }

        setRegionalOptions({
          type: regionalType,
          data,
        });

        // Configure Country-Based Defaults
        if (regionalType === "taxOptions") {
          setAddressTax((previous) => createAddressTax(data, previous));
        }

        if (regionalType === "bankingOptions") {
          setBanking((previous) => ({
            ...previous,

            bankCountryCode: regionalCountry,
          }));
        }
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
  }, [
    token,
    loading,
    regionalType,
    regionalCountry,
    regionalReloadKey,
    setupStatus,
  ]);

  // Clear Individual Field Error
  function clearFieldError(name) {
    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setError("");
  }

  // Update Step 1 Configuration
  function handleConfigurationChange(name, value) {
    setConfiguration((previous) =>
      updateBusinessConfiguration(previous, name, value)
    );

    clearFieldError(name);
  }

  // Change Business Country
  function handleCountryChange(value) {
    const country = options.countries.find((item) => item.code === value);

    if (!country || configuration.countryCode === value) {
      return;
    }

    setConfiguration((previous) =>
      applyCountryDefaults(previous, country, options)
    );

    setBankSaved(false);
    setRegionalOptions(null);
    setRegionalError("");

    setErrors({});
    setError("");
  }

  // Update Step 2 Information
  function handleInformationChange(name, value) {
    setInformation((previous) => ({
      ...previous,
      [name]: value,
    }));

    clearFieldError(name);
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

  // Update Address and Tax Information
  function handleAddressTaxChange(name, value) {
    setAddressTax((previous) => {
      const result = {
        ...previous,
        [name]: value,
      };

      if (name === "taxIdType" && previous.taxIdType !== value) {
        const identifier = validRegionalOptions?.taxIdTypes.find(
          (item) => item.key === value
        );

        result.taxLabel = value === "custom" ? "" : identifier?.name || "";
      }

      return result;
    });

    clearFieldError(name);
  }

  // Change Bank Country
  function handleBankCountryChange(value) {
    if (busy || value === bankCountryCode) return;

    const country = options.countries.find((item) => item.code === value);

    if (!country) return;

    // Confirm Replacement of Existing Banking Information
    if (bankCountryCode) {
      const confirmed = window.confirm(
        "Changing the bank country will clear existing banking details and payment visibility settings when saved. Do you want to continue?"
      );

      if (!confirmed) return;

      setResetBankDetails(true);
    }

    // Reset Country-Specific Banking Fields
    setBanking((previous) => ({
      ...createBankingInformation({ countryCode: value }, {}),

      showSignatureOnInvoice: previous.showSignatureOnInvoice,
    }));

    setBankSaved(false);
    setRegionalOptions(null);
    setRegionalError("");

    setErrors({});
    setError("");
  }

  // Update Banking Information
  function handleBankingChange(name, value) {
    setBanking((previous) => ({
      ...previous,
      [name]: value,
    }));

    setBankSaved(false);

    clearFieldError(name);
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

    setBankSaved(false);

    clearFieldError(`paymentVisibility.${name}`);
  }

  // Select Business Signature
  function handleSignatureChange(file) {
    setSignatureFile(file);
    setBankSaved(false);

    clearFieldError("signature");
  }

  // Update Signature Visibility
  function handleSignatureVisibility(value) {
    setBanking((previous) => ({
      ...previous,

      showSignatureOnInvoice: value,
    }));

    setBankSaved(false);

    clearFieldError("showSignatureOnInvoice");
    clearFieldError("signature");
  }

  // Handle Terms Acceptance
  function handleTermsChange(accepted) {
    setAcceptedTermsVersion(accepted ? termsVersion : "");

    clearFieldError("termsAccepted");
  }

  // Save Business Setup Step
  async function saveStep(step, data) {
    if (busy) return null;

    setSaving(true);
    setError("");

    try {
      const response = await saveBusinessStep(step, data, token);

      if (!response.data.status) {
        setError(response.data.message || `Unable to save step ${step}`);

        return null;
      }

      // Update Setup Progress
      const setupProgress = response.data.data;

      setProgress(setupProgress);

      setCurrentStep(setupProgress.currentStep || step);

      // Restore Updated Image URLs
      if (typeof setupProgress.businessLogo === "string") {
        setSavedLogo(setupProgress.businessLogo);
      }

      if (typeof setupProgress.signature === "string") {
        setSavedSignature(setupProgress.signature);
      }

      // Refresh Shared Business Status
      try {
        await refreshBusinessStatus();
      } catch {
        setError("Step saved, but business status could not be refreshed.");
      }

      return setupProgress;
    } catch (error) {
      setErrors(error.response?.data?.errors || {});

      setError(error.response?.data?.message || `Unable to save step ${step}`);

      return null;
    } finally {
      setSaving(false);
    }
  }

  // Save Step 1 - Business Configuration
  async function handleSaveConfiguration() {
    const validation = validateBusinessConfiguration(configuration, options);

    setErrors(validation.errors);
    setError("");

    if (!validation.status) return;

    const success = await saveStep(1, configuration);

    if (success) {
      // Configure Default Phone Country
      setInformation((previous) => ({
        ...previous,

        phoneCountryCode:
          previous.phoneCountryCode || configuration.countryCode,
      }));

      // Configure Default Bank Country
      setBanking((previous) => ({
        ...previous,

        bankCountryCode: previous.bankCountryCode || configuration.countryCode,
      }));
    }
  }

  // Save Step 2 - Business Information
  async function handleSaveInformation() {
    const validation = validateBusinessInformation(information, options);

    setErrors(validation.errors);
    setError("");

    if (!validation.status) return;

    // Validate Selected Logo
    const logoError = validateBusinessLogo(logoFile);

    if (logoError) {
      setErrors({
        businessLogo: logoError,
      });

      return;
    }

    // Prepare Business Information
    const data = {
      ...information,

      businessName: information.businessName.trim(),
      ownerName: information.ownerName.trim(),
      phone: information.phone.trim(),
      email: information.email.trim(),
      website: information.website.trim(),
    };

    let requestData = data;

    // Prepare Business Logo Upload
    if (logoFile) {
      const formData = new FormData();

      Object.entries(data).forEach(([name, value]) => {
        formData.append(name, value);
      });

      formData.append("businessLogo", logoFile);

      requestData = formData;
    }

    const success = await saveStep(2, requestData);

    if (success) {
      setLogoFile(null);
    }
  }

  // Save Step 3 - Address and Tax Information
  async function handleSaveAddressTax() {
    if (loadingRegional || !validRegionalOptions) {
      setError("Please load country tax options first");
      return;
    }

    const validation = validateAddressTax(
      addressTax,
      countryCode,
      validRegionalOptions
    );

    setErrors(validation.errors);
    setError("");

    if (!validation.status) return;

    const success = await saveStep(3, validation.data);

    if (success) {
      setAddressTax(validation.data);
    }
  }

  // Save Step 4 - Banking and Signature Information
  async function handleSaveBanking() {
    if (busy || loadingRegional || !validRegionalOptions) {
      return false;
    }

    setErrors({});
    setError("");

    // Validate Banking Information
    const validation = validateBankingInformation(
      {
        ...banking,
        bankCountryCode,
      },
      validRegionalOptions,
      savedBank,
      resetBankDetails
    );

    setErrors(validation.errors);

    if (!validation.status) {
      return false;
    }

    // Validate Signature Visibility
    if (banking.showSignatureOnInvoice && !signatureFile && !savedSignature) {
      setErrors({
        signature: "Please upload a signature before displaying it",
      });

      return false;
    }

    // Validate Optimized Signature Image
    if (
      signatureFile &&
      (signatureFile.size === 0 ||
        signatureFile.size >= 500000 ||
        !["image/webp", "image/png"].includes(signatureFile.type))
    ) {
      setErrors({
        signature: "Invalid optimized signature image",
      });

      return false;
    }

    const data = validation.data;

    let requestData = data;

    // Prepare Signature Upload
    if (signatureFile) {
      const formData = new FormData();

      Object.entries(data).forEach(([name, value]) => {
        if (typeof value === "object" && value !== null) {
          formData.append(name, JSON.stringify(value));
        } else {
          formData.append(name, String(value));
        }
      });

      formData.append("signature", signatureFile);

      requestData = formData;
    }

    const success = await saveStep(4, requestData);

    if (!success) {
      return false;
    }

    // Update Saved Account Status
    setSavedBank((previous) => ({
      bankCountryCode,

      hasAccountNumber: Object.hasOwn(data, "accountNumber")
        ? Boolean(data.accountNumber)
        : previous.hasAccountNumber,

      hasIban: Object.hasOwn(data, "iban")
        ? Boolean(data.iban)
        : previous.hasIban,

      bankDetailsMasked: true,
    }));

    // Clear Private Account Input Values
    setBanking((previous) => ({
      ...previous,
      ...data,

      accountNumber: "",
      confirmAccountNumber: "",

      iban: "",
      confirmIban: "",
    }));

    setSignatureFile(null);
    setResetBankDetails(false);
    setBankSaved(true);

    return true;
  }

  // Complete Business Setup
  async function handleCompleteSetup() {
    if (busy) return;

    setError("");
    setErrors({});

    // Validate Terms Configuration
    if (!termsAvailable) {
      setError("Latest terms and conditions are unavailable");

      return;
    }

    // Validate Terms Acceptance
    if (!termsAccepted) {
      setErrors({
        termsAccepted: "Please accept the terms and conditions",
      });

      return;
    }

    // Save Pending Banking and Signature Information
    if (!bankSaved || !progress.completedSteps?.includes(4)) {
      const success = await handleSaveBanking();

      if (!success) return;
    }

    setSaving(true);

    try {
      // Complete Business and Invoice Setup
      const response = await completeBusinessSetup(
        {
          termsAccepted: true,
          termsVersion,
        },
        token
      );

      const setupProgress = response.data.data;

      if (!response.data.status || setupProgress?.setupStatus !== "completed") {
        setError(response.data.message || "Unable to complete business setup");

        return;
      }

      // Update Setup Progress
      setProgress(setupProgress);

      // Refresh Business Status and Redirect
      try {
        const status = await refreshBusinessStatus();

        if (status?.setupStatus === "completed") {
          navigate("/", {
            replace: true,
          });
        } else {
          setError(
            "Setup completed. Please refresh and continue to the dashboard."
          );
        }
      } catch {
        setError("Setup completed. Unable to refresh business status.");
      }
    } catch (error) {
      setErrors(error.response?.data?.errors || {});

      setError(
        error.response?.data?.message || "Unable to complete business setup"
      );
    } finally {
      setSaving(false);
    }
  }

  // Continue Current Setup Step
  function handleContinue() {
    if (busy) return;

    if (currentStep === 1) {
      return handleSaveConfiguration();
    }

    if (currentStep === 2) {
      return handleSaveInformation();
    }

    if (currentStep === 3) {
      return handleSaveAddressTax();
    }

    if (currentStep === 4) {
      return handleCompleteSetup();
    }
  }

  // Navigate to Previous Step
  function handleBack() {
    if (busy) return;

    setError("");
    setErrors({});

    setCurrentStep((previous) => Math.max(previous - 1, 1));
  }

  // Skip Complete Business Setup
  async function handleSkipSetup() {
    if (busy) return;

    setSaving(true);
    setError("");

    try {
      const response = await skipBusinessSetup(token);

      if (!response.data.status) {
        setError(response.data.message);
        return;
      }

      setProgress(response.data.data);

      const status = await refreshBusinessStatus();

      if (status?.setupStatus === "skipped") {
        navigate("/", {
          replace: true,
        });
      } else {
        setError("Setup skipped. Unable to refresh business status.");
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to skip business setup"
      );
    } finally {
      setSaving(false);
    }
  }

  // Resume Saved Business Setup
  async function handleResumeSetup() {
    if (busy) return;

    setSaving(true);
    setError("");

    try {
      const response = await resumeBusinessSetup(token);

      if (!response.data.status) {
        setError(response.data.message);
        return;
      }

      const setupProgress = response.data.data;

      setProgress(setupProgress);

      setCurrentStep(setupProgress.currentStep || 1);

      await refreshBusinessStatus();
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to resume business setup"
      );
    } finally {
      setSaving(false);
    }
  }

  // Return to Dashboard
  async function handleDashboard() {
    try {
      const status = await refreshBusinessStatus();

      if (status && ["skipped", "completed"].includes(status.setupStatus)) {
        navigate("/", {
          replace: true,
        });
      } else {
        setError("Unable to refresh business status");
      }
    } catch {
      setError("Unable to refresh business status");
    }
  }

  // Setup Loading
  if (loading) {
    return (
      <>
        <div className="business-setup-state">
          <span className="business-setup-page-spinner" />

          <p>Loading business setup...</p>
        </div>
      </>
    );
  }

  // Setup Loading Error
  if (!options || !progress) {
    return (
      <>
        <div className="business-setup-state">
          <h2>Unable to load business setup</h2>

          <p>{error}</p>

          <button
            type="button"
            className="business-setup-primary-btn"
            onClick={() => setReloadKey((previous) => previous + 1)}
          >
            Try Again
          </button>
        </div>
      </>
    );
  }

  // Resume Skipped Setup
  if (progress.setupStatus === "skipped") {
    return (
      <>
        <div className="business-setup-state">
          <div className="business-setup-state-card">
            <h2>Resume your business setup</h2>

            <p>
              Continue from Step {progress.currentStep || 1}. Your saved
              business information is available.
            </p>

            {error && (
              <div className="business-setup-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="button"
              className="business-setup-primary-btn"
              onClick={handleResumeSetup}
              disabled={busy}
            >
              {saving ? "Please wait..." : "Resume setup"}
            </button>

            <button
              type="button"
              className="business-setup-secondary-btn"
              onClick={handleDashboard}
              disabled={busy}
            >
              Back to dashboard
            </button>
          </div>
        </div>
      </>
    );
  }

  // Completed Business Setup
  if (progress.setupStatus === "completed") {
    return (
      <>
        <div className="business-setup-state">
          <h2>Business setup completed</h2>

          {error && (
            <div className="business-setup-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="button"
            className="business-setup-primary-btn"
            onClick={handleDashboard}
            disabled={busy}
          >
            Go to dashboard
          </button>
        </div>
      </>
    );
  }

  // Frontend UI
  return (
    <>
      <main className="business-setup-page">
        <BusinessSetupLayout
          currentStep={currentStep}
          completedSteps={progress.completedSteps || []}
          loading={busy}
          disabled={
            (currentStep >= 3 && (loadingRegional || !validRegionalOptions)) ||
            (currentStep === 4 && !termsAvailable)
          }
          error={error}
          continueLabel={currentStep === 4 ? "Start billing" : "Continue"}
          onBack={handleBack}
          onSkipSetup={handleSkipSetup}
          onContinue={handleContinue}
        >
          {/* Country Options Loading Error */}
          {currentStep >= 3 && regionalError && (
            <section className="business-setup-card">
              <div className="business-setup-error" role="alert">
                {regionalError}
              </div>

              <button
                type="button"
                className="business-setup-secondary-btn"
                onClick={() => setRegionalReloadKey((previous) => previous + 1)}
                disabled={loadingRegional || busy}
              >
                Try Again
              </button>
            </section>
          )}

          {/* Step 1 - Business Configuration */}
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
            <BusinessInformationStep
              data={information}
              options={options}
              errors={errors}
              loading={busy}
              logoFile={logoFile}
              savedLogo={savedLogo}
              onChange={handleInformationChange}
              onLogoChange={handleLogoChange}
            />
          )}

          {/* Step 3 - Address and Tax Information */}
          {currentStep === 3 && (
            <AddressTaxStep
              data={addressTax}
              country={selectedCountry}
              taxOptions={validRegionalOptions}
              errors={errors}
              loading={busy || loadingRegional}
              onChange={handleAddressTaxChange}
            />
          )}

          {/* Step 4 - Banking and Signature Information */}
          {currentStep === 4 && (
            <>
              <BankingStep
                data={{
                  ...banking,
                  bankCountryCode,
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
                loading={busy || loadingRegional}
                onChange={handleBankingChange}
                onCountryChange={handleBankCountryChange}
                onVisibilityChange={handleVisibilityChange}
              />

              {/* Business Signature */}
              <SignatureUploader
                signatureFile={signatureFile}
                savedSignature={savedSignature}
                showSignature={banking.showSignatureOnInvoice}
                loading={saving}
                error={errors.signature}
                visibilityError={errors.showSignatureOnInvoice}
                onChange={handleSignatureChange}
                onVisibilityChange={handleSignatureVisibility}
                onProcessingChange={setProcessingSignature}
              />

              {/* Terms and Conditions */}
              <BusinessTerms
                accepted={termsAccepted}
                termsVersion={termsVersion}
                loading={busy}
                error={errors.termsAccepted}
                onChange={handleTermsChange}
              />

              {/* Saved Payment Information */}
              {bankSaved && progress.completedSteps?.includes(4) && (
                <div className="business-setup-success" role="status">
                  Payment details saved successfully.
                </div>
              )}
            </>
          )}
        </BusinessSetupLayout>
      </main>
    </>
  );
}

export default BusinessSetupPage;
