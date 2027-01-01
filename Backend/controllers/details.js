const Details = require("../models/Details");
const { encryptData, decryptData } = require("../utils/encryption");
const {
  currencies,
  languages,
  appLanguages,
  documentLabels,
  setupDocumentLabels,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
  DEFAULT_APP_LANGUAGE,
  DEFAULT_DOCUMENT_LABEL,
} = require("../constants/invoiceOptions");
const { businessTypes } = require("../constants/businessTypes");
const { countries, getCountry } = require("../constants/countries");
const { getTaxOptions } = require("../constants/taxOptions");
const {
  getBankingOptions,
  defaultPaymentVisibility,
} = require("../constants/bankingOptions");
const {
  validateTextFields,
  validateBusinessConfiguration,
  validateBusinessInformation,
  isValidEmail,
} = require("../utils/businessValidation");
const { validateAddressTax } = require("../utils/taxValidation");
const {
  validateBankingInformation,
  maskAccountNumber,
  isValidIfsc,
  isValidSwift,
  isValidUpiId,
} = require("../utils/bankValidation");
const {
  uploadImages,
  getImageUrl,
  removeUncommittedImages,
  CloudinaryServiceError,
} = require("../services/cloudinaryService");

// Business Setup Configuration add in .env file
const TERMS_VERSION = process.env.TERMS_VERSION;
const SCHEMA_VERSION = process.env.SCHEMA_VERSION;
const TOTAL_STEPS = process.env.TOTAL_STEPS;

// Step 1 - Business Configuration Fields
const configurationFields = [
  "countryCode",
  "businessType",
  "defaultCurrency",
  "displayCurrency",
  "appLanguage",
  "invoiceLanguage",
  "locale",
  "dateFormat",
  "invoicePaperSize",
];
// Step 2 - Business Information Fields
const businessFields = [
  "businessName",
  "ownerName",
  "phoneCountryCode",
  "phone",
  "email",
  "website",
  "documentLabel",
];
// Step 3 - Address and Tax Fields
const addressTaxFields = [
  "address",
  "addressLine2",
  "city",
  "state",
  "postalCode",
  "taxIdType",
  "taxType",
  "taxLabel",
  "taxNumber",
  "taxRegistrationStatus",
  "defaultTaxMode",
  "defaultTaxPricing",
];
// Step 4 - Banking Fields
const bankingFields = [
  "bankCountryCode",
  "accountHolderName",
  "bankName",
  "branchName",
  "accountType",
  "accountNumber",
  "confirmAccountNumber",
  "ifscCode",
  "swiftCode",
  "iban",
  "confirmIban",
  "routingNumber",
  "sortCode",
  "bsbCode",
  "institutionNumber",
  "transitNumber",
  "upiId",
  "paymentInstructions",
  "paymentVisibility",
  "showSignatureOnInvoice",
];

// Private Business Fields
const privateFields = [
  "ownerName",
  "phone",
  "email",
  "address",
  "addressLine2",
  "postalCode",
  "taxLabel",
  "taxNumber",
  "accountHolderName",
  "bankName",
  "branchName",
  "accountType",
  "accountNumber",
  "ifscCode",
  "swiftCode",
  "iban",
  "routingNumber",
  "sortCode",
  "bsbCode",
  "institutionNumber",
  "transitNumber",
  "upiId",
  "paymentInstructions",
  "ifscSwiftCode",
];
// Business Profile Fields
const profileFields = [
  ...new Set([
    ...configurationFields,
    ...businessFields,
    ...addressTaxFields,
    ...bankingFields,
    "country",
    "customLabel",
    "ifscSwiftCode",
    "invoiceTemplate",
    "invoicePrefix",
  ]),
].filter((field) => !["confirmAccountNumber", "confirmIban"].includes(field));
// Select Private Database Fields
const privateSelection = [...privateFields, "signature"]
  .map((field) => `+${field}`)
  .join(" ");
// Legacy Business Fields
const legacyFieldLimits = {
  businessName: 150,
  phone: 40,
  email: 254,
  address: 250,
  city: 100,
  state: 100,
  country: 100,
  documentLabel: 30,
  customLabel: 50,
  defaultCurrency: 3,
  invoiceLanguage: 10,
  taxLabel: 50,
  taxNumber: 64,
  upiId: 100,
  bankName: 150,
  accountNumber: 34,
  confirmAccountNumber: 34,
  ifscSwiftCode: 20,
};

// Controller Error
class DetailsError extends Error {
  constructor(statusCode, message, errors = null) {
    super(message);

    this.name = "DetailsError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

// Validate Request Body
function getRequestBody(req) {
  const body = req.body ?? {};

  if (
    typeof body !== "object" ||
    Array.isArray(body) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(body))
  ) {
    throw new DetailsError(400, "Invalid request body");
  }

  const data = { ...body };

  // Convert Multipart Form Values
  if (req.is("multipart/form-data")) {
    for (const field of ["showSignatureOnInvoice", "termsAccepted"]) {
      if (data[field] === "true") {
        data[field] = true;
      } else if (data[field] === "false") {
        data[field] = false;
      }
    }

    if (typeof data.paymentVisibility === "string") {
      try {
        data.paymentVisibility = JSON.parse(data.paymentVisibility);
      } catch {
        throw new DetailsError(400, "Invalid payment visibility settings");
      }
    }
  }

  return data;
}
// Validate Allowed Request Fields
function validateAllowedFields(body, allowedFields) {
  const invalidFields = Object.keys(body).filter(
    (field) => !allowedFields.includes(field)
  );

  if (invalidFields.length) {
    throw new DetailsError(400, "Request contains unsupported fields", {
      body: "Please check the submitted fields",
    });
  }
}
// Pick Required Fields
function pickFields(body, fields) {
  return Object.fromEntries(
    Object.entries(body).filter(([field]) => fields.includes(field))
  );
}
// Check Validation Result
function validateResult(result) {
  if (!result.status) {
    throw new DetailsError(
      400,
      result.message || "Please check the entered information",
      result.errors
    );
  }

  return result.data;
}
// Validate Uploaded Image Fields
function validateImageFields(req, allowedFields = []) {
  const files = Object.keys(req.files || {});

  if (files.some((field) => !allowedFields.includes(field))) {
    throw new DetailsError(400, "Unexpected image upload for this operation");
  }
}

// Find Business Profile
async function findDetails(userId) {
  return Details.findOne({ userId }).select(privateSelection);
}

// Create New Business Setup
function createSetup(userId, setupStatus = "in_progress") {
  return new Details({
    userId,
    setupStatus,
    schemaVersion: SCHEMA_VERSION,
    currentStep: 1,
    completedSteps: [],
    paymentVisibility: {
      ...defaultPaymentVisibility,
    },
    showSignatureOnInvoice: false,
  });
}

// Decrypt Existing Business Information
function getDecryptedDetails(result) {
  if (!result) {
    return {};
  }

  const source = result.toObject({
    getters: false,
    virtuals: false,
    transform: false,
  });

  const data = {};

  for (const field of profileFields) {
    data[field] = privateFields.includes(field)
      ? decryptData(source[field])
      : source[field];
  }

  return data;
}

// Encrypt and Apply Validated Information
function applyDetails(result, data) {
  const values = {};

  for (const [field, value] of Object.entries(data)) {
    if (!profileFields.includes(field)) {
      throw new Error("Unsupported business field");
    }

    if (privateFields.includes(field)) {
      if (typeof value !== "string") {
        throw new Error("Invalid private field value");
      }

      values[field] = encryptData(value);
    } else {
      values[field] = value;
    }
  }

  result.set(values);
}

// Get Business Setup Progress
function getSetupProgress(result) {
  if (!result) {
    return {
      setupStatus: "not_started",
      currentStep: 1,
      completedSteps: [],
      totalSteps: TOTAL_STEPS,
      progress: 0,
      isSetupComplete: false,
      isSkipped: false,
      isLegacyProfile: false,
    };
  }

  const isLegacyProfile = !result.setupStatus;

  const setupStatus = isLegacyProfile ? "completed" : result.setupStatus;

  const completedSteps = isLegacyProfile
    ? [1, 2, 3, 4]
    : [...new Set(result.completedSteps || [])].sort((a, b) => a - b);

  return {
    setupStatus,
    currentStep: isLegacyProfile ? TOTAL_STEPS : result.currentStep || 1,

    completedSteps,
    totalSteps: TOTAL_STEPS,

    progress: Math.round((completedSteps.length / TOTAL_STEPS) * 100),

    isSetupComplete: setupStatus === "completed",
    isSkipped: setupStatus === "skipped",
    isLegacyProfile,

    setupCompletedAt: result.setupCompletedAt || null,
    setupSkippedAt: result.setupSkippedAt || null,
  };
}

// Return Authorized Business Information
function getDetailsData(result, includeBankDetails = false) {
  const data = getDecryptedDetails(result);

  const accountNumber = data.accountNumber || "";
  const iban = data.iban || "";

  if (!includeBankDetails) {
    data.accountNumber = maskAccountNumber(accountNumber);
    data.iban = maskAccountNumber(iban);
  }

  return {
    _id: result._id,
    ...data,

    hasAccountNumber: Boolean(accountNumber),
    hasIban: Boolean(iban),
    bankDetailsMasked: !includeBankDetails,

    businessLogo: getImageUrl(result.businessLogo),
    signature: getImageUrl(result.signature),

    termsAccepted: result.termsAccepted,
    termsAcceptedAt: result.termsAcceptedAt,
    termsVersion: result.termsVersion,

    invoiceSetupCompleted: result.invoiceSetupCompleted,

    ...getSetupProgress(result),
  };
}

// Accept Terms and Conditions
function acceptTerms(result, body) {
  if (result.termsAccepted === true && result.termsVersion === TERMS_VERSION) {
    return;
  }

  if (
    ![true, "true"].includes(body.termsAccepted) ||
    body.termsVersion !== TERMS_VERSION
  ) {
    throw new DetailsError(400, "Please accept the terms and conditions", {
      termsAccepted: "Please accept the latest terms and conditions",
    });
  }

  result.termsAccepted = true;
  result.termsAcceptedAt = new Date();
  result.termsVersion = TERMS_VERSION;
}

// Validate Country Changes
function validateCountryChange(existing, countryCode) {
  if (!existing.countryCode || existing.countryCode === countryCode) {
    return;
  }

  const hasCountrySpecificDetails = [
    "postalCode",
    "taxIdType",
    "taxType",
    "taxLabel",
    "taxNumber",
  ].some((field) => Boolean(existing[field]));

  const hasActiveTaxMode =
    existing.defaultTaxMode && existing.defaultTaxMode !== "none";

  const hasRegisteredTax = existing.taxRegistrationStatus === "registered";

  const hasBankWithoutCountry =
    !existing.bankCountryCode &&
    Boolean(
      existing.accountNumber ||
      existing.iban ||
      existing.ifscSwiftCode ||
      existing.upiId ||
      existing.bankName
    );

  if (
    hasCountrySpecificDetails ||
    hasActiveTaxMode ||
    hasRegisteredTax ||
    hasBankWithoutCountry
  ) {
    throw new DetailsError(
      409,
      "Review and clear country-specific information before changing country",
      {
        countryCode:
          "Existing tax, postal or banking details need to be reviewed",
      }
    );
  }
}

// Prepare Business Configuration for set default value
function prepareConfiguration(body, existing, useCountryDefaults = false) {
  const data = { ...body };

  if (typeof data.countryCode === "string") {
    const countryCode = data.countryCode.trim().toUpperCase();

    const country = getCountry(countryCode);

    if (country) {
      validateCountryChange(existing, countryCode);

      const firstSelection = !existing.countryCode;

      const countryChanged = existing.countryCode !== countryCode;

      if (firstSelection || (useCountryDefaults && countryChanged)) {
        if (!Object.hasOwn(data, "defaultCurrency")) {
          data.defaultCurrency = country.defaultCurrency || "";
        }

        if (!Object.hasOwn(data, "displayCurrency")) {
          data.displayCurrency = "";
        }

        if (firstSelection && !Object.hasOwn(data, "appLanguage")) {
          data.appLanguage = country.appLanguage || DEFAULT_APP_LANGUAGE;
        }

        if (firstSelection && !Object.hasOwn(data, "invoiceLanguage")) {
          data.invoiceLanguage = country.invoiceLanguage || DEFAULT_LANGUAGE;
        }

        if (!Object.hasOwn(data, "locale")) {
          data.locale = `${data.appLanguage || existing.appLanguage || DEFAULT_APP_LANGUAGE
            }-${country.code}`;
        }

        if (firstSelection && !Object.hasOwn(data, "invoicePaperSize")) {
          data.invoicePaperSize = country.paperSize || "A4";
        }
      }
    }
  }

  return data;
}

// Validate Signature Visibility
function validateSignature(req, result) {
  const uploadedSignature = req.files?.signature?.[0];

  if (
    result.showSignatureOnInvoice === true &&
    !result.signature &&
    !uploadedSignature
  ) {
    throw new DetailsError(400, "Please upload a signature", {
      signature: "Signature is required before displaying it",
    });
  }
}

// Save Profile and Upload Business Images
async function saveDetails(req, result) {
  const uploadedImages = [];
  let saveAttempted = false;

  try {
    await result.validate();

    await uploadImages(req, result, uploadedImages);

    await result.validate();

    saveAttempted = true;

    await result.save();
  } catch (error) {
    // Clean Up Only Confirmed Uncommitted Images
    if (!saveAttempted) {
      await removeUncommittedImages(uploadedImages);
    }

    throw error;
  }

  return result;
}

// Common Error Handling
function handleError(resp, error) {
  // Temporary Debugging
  console.error("Error Name:", error.name);
  console.error("Error Message:", error.message);
  console.error("Error Code:", error.code);
  console.error("Error Stack:", error.stack);
  if (
    error instanceof DetailsError ||
    error instanceof CloudinaryServiceError
  ) {
    return resp.status(error.statusCode).json({
      status: false,
      message: error.message,
      ...(error.errors ? { errors: error.errors } : {}),
      data: null,
    });
  }

  if (error.code === 11000) {
    return resp.status(409).json({
      status: false,
      message: "Business profile already exists",
      data: null,
    });
  }

  if (error.name === "VersionError" || error.name === "DocumentNotFoundError") {
    return resp.status(409).json({
      status: false,
      message: "Business profile changed. Please try again",
      data: null,
    });
  }

  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid business information",
      data: null,
    });
  }

  console.error("Business details operation failed");

  return resp.status(500).json({
    status: false,
    message: "Unable to process business information",
    data: null,
  });
}

// Validate Migration Section
function getMigrationSection(body, section, allowedFields) {
  const data = body[section];

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(data))
  ) {
    throw new DetailsError(400, `Invalid ${section} information`);
  }

  validateAllowedFields(data, allowedFields);

  return { ...data };
}

// POST - Migrate Legacy Business Profile
async function handleSetupMigrate(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    const body = getRequestBody(req);

    // Validate Migration Request
    validateAllowedFields(body, [
      "configuration",
      "business",
      "addressTax",
      "banking",
      "legacyBankCodeAction",
      "confirmMigration",
      "termsAccepted",
      "termsVersion",
    ]);

    if (body.confirmMigration !== true) {
      throw new DetailsError(400, "Please confirm business profile migration");
    }

    validateImageFields(req);

    // Find Existing Business Profile
    const result = await findDetails(userId);

    if (!result) {
      throw new DetailsError(404, "Business profile not found");
    }

    // Verify Legacy Profile
    if (result.setupStatus != null || result.schemaVersion != null) {
      throw new DetailsError(
        409,
        "This business profile does not require legacy migration"
      );
    }

    const existing = getDecryptedDetails(result);

    const legacyBankCode = (existing.ifscSwiftCode || "")
      .trim()
      .toUpperCase()
      .replace(/\s/g, "");

    // Prepare Migration Sections
    const configuration = getMigrationSection(
      body,
      "configuration",
      configurationFields
    );

    const business = getMigrationSection(body, "business", businessFields);

    const addressTax = getMigrationSection(
      body,
      "addressTax",
      addressTaxFields
    );

    const banking = getMigrationSection(body, "banking", bankingFields);

    // Validate Business Configuration
    if (
      !configuration.countryCode ||
      !configuration.businessType ||
      !configuration.defaultCurrency
    ) {
      throw new DetailsError(400, "Please complete business configuration");
    }

    const preparedConfiguration = prepareConfiguration(
      configuration,
      existing,
      true
    );

    const configurationData = validateResult(
      validateBusinessConfiguration(preparedConfiguration, existing)
    );

    applyDetails(result, configurationData);

    Object.assign(existing, configurationData);

    // Validate Business Information
    const businessData = validateResult(
      validateBusinessInformation(business, existing)
    );

    // Clear Unused Custom Document Label
    const documentLabel = businessData.documentLabel ?? existing.documentLabel;

    if (documentLabel !== "Custom") {
      businessData.customLabel = "";
    }

    applyDetails(result, businessData);

    Object.assign(existing, businessData);

    // Validate Address and Tax Information
    const addressTaxData = validateResult(
      validateAddressTax(addressTax, existing)
    );

    applyDetails(result, addressTaxData);

    Object.assign(existing, addressTaxData);

    // Validate Payment Visibility
    const visibility = banking.paymentVisibility;

    const visibilityFields = [
      "showBankDetails",
      "showUpiId",
      "showPaymentInstructions",
    ];

    if (
      !visibility ||
      typeof visibility !== "object" ||
      Array.isArray(visibility)
    ) {
      throw new DetailsError(
        400,
        "Please review invoice payment visibility settings"
      );
    }

    validateAllowedFields(visibility, visibilityFields);

    for (const field of visibilityFields) {
      if (
        !Object.hasOwn(visibility, field) ||
        typeof visibility[field] !== "boolean"
      ) {
        throw new DetailsError(400, "Invalid payment visibility settings");
      }
    }

    // Validate Signature Visibility
    if (typeof banking.showSignatureOnInvoice !== "boolean") {
      throw new DetailsError(400, "Please review signature visibility");
    }

    // Validate Bank Country
    if (
      typeof banking.bankCountryCode !== "string" ||
      !banking.bankCountryCode.trim()
    ) {
      throw new DetailsError(400, "Please confirm your bank country");
    }

    // Review Legacy Banking Code
    if (legacyBankCode) {
      if (!["transfer", "remove"].includes(body.legacyBankCodeAction)) {
        throw new DetailsError(
          400,
          "Please review your existing IFSC or SWIFT code",
          {
            legacyBankCodeAction:
              "Transfer or explicitly remove the old banking code",
          }
        );
      }
    }

    // Validate International Banking Information
    const bankingData = validateResult(
      validateBankingInformation(banking, existing)
    );

    // Verify Legacy Banking Code Transfer
    if (legacyBankCode && body.legacyBankCodeAction === "transfer") {
      const transferredCodes = [bankingData.ifscCode, bankingData.swiftCode]
        .filter((value) => typeof value === "string")
        .map((value) => value.trim().toUpperCase().replace(/\s/g, ""));

      if (!transferredCodes.includes(legacyBankCode)) {
        throw new DetailsError(
          400,
          "Please transfer the existing banking code",
          {
            legacyBankCodeAction:
              "Transfer the old code to a valid IFSC or SWIFT field",
          }
        );
      }
    }

    applyDetails(result, bankingData);

    // Remove Obsolete Banking Field After Review
    if (legacyBankCode) {
      applyDetails(result, {
        ifscSwiftCode: "",
      });
    }

    // Validate Business Signature
    validateSignature(req, result);

    // Validate Terms and Conditions
    acceptTerms(result, body);

    // Complete Legacy Profile Migration
    result.setupStatus = "completed";
    result.schemaVersion = Number(SCHEMA_VERSION);
    result.currentStep = TOTAL_STEPS;
    result.completedSteps = [1, 2, 3, 4];
    result.setupCompletedAt = new Date();
    result.setupSkippedAt = null;

    // Save Profile Without Changing Invoice Preferences
    await saveDetails(req, result);

    return resp.status(200).json({
      status: true,
      message: "Business profile migrated successfully",
      data: getSetupProgress(result),
    });
  });
}
// Execute Authorized Business Operation
// Handle Authenticated Business Requests
async function handleRequest(req, resp, callback) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = String(req.user?.id || "");

    // Validate User Authentication
    if (!/^[a-fA-F0-9]{24}$/.test(userId)) {
      throw new DetailsError(401, "Invalid user authentication");
    }

    return await callback(userId);
  } catch (error) {
    return handleError(resp, error);
  }
}
// GET - Setup Options
// Endpoint: /details/options
async function handleInvoiceOptions(req, resp) {
  return handleRequest(req, resp, async () => {
    let country = null;

    if (req.query.countryCode !== undefined) {
      if (typeof req.query.countryCode !== "string") {
        throw new DetailsError(400, "Invalid country code");
      }

      country = getCountry(req.query.countryCode);

      if (!country) {
        throw new DetailsError(400, "Invalid country code");
      }
    }

    return resp.status(200).json({
      status: true,
      message: "Business setup options found",

      data: {
        countries,
        currencies,
        languages,
        appLanguages,
        businessTypes,

        documentLabels,
        setupDocumentLabels,

        defaultCurrency: DEFAULT_CURRENCY,
        defaultLanguage: DEFAULT_LANGUAGE,
        defaultAppLanguage: DEFAULT_APP_LANGUAGE,

        defaultDocumentLabel: DEFAULT_DOCUMENT_LABEL,
        termsVersion: TERMS_VERSION,

        selectedCountry: country,

        taxOptions: country ? getTaxOptions(country.code) : null,

        bankingOptions: country ? getBankingOptions(country.code) : null,
      },
    });
  });
}

// GET - Business Setup Status
// Endpoint: /details/status
async function handleDetailsStatus(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    const result = await Details.findOne({ userId });

    const progress = getSetupProgress(result);

    return resp.status(200).json({
      status: true,
      message: "Business setup status found",

      data: {
        ...progress,

        businessName: result?.businessName || "",

        businessLogo: getImageUrl(result?.businessLogo),

        // Currency and Regional Preferences
        businessType: result?.businessType || "",
        countryCode: result?.countryCode || "",
        defaultCurrency: result?.defaultCurrency || "",
        displayCurrency: result?.displayCurrency || "",
        locale: result?.locale || "",
        appLanguage: result?.appLanguage || "",
        invoiceLanguage: result?.invoiceLanguage || "",
        documentLabel: result?.documentLabel || "",
        customLabel: result?.customLabel || "",
      },
    });
  });
}

// GET - Saved Business Setup
// Endpoint: /details/setup
async function handleSetupGet(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    const result = await findDetails(userId);

    if (!result) {
      return resp.status(200).json({
        status: true,
        message: "Business setup not started",
        data: getSetupProgress(null),
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Business setup found",

      data: getDetailsData(result, req.query.includeBankDetails === "true"),
    });
  });
}

// PUT - Save Business Setup Step
// Endpoint: /details/setup/step/:step
// PUT - Save Business Setup Step
async function handleSetupStep(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    const body = getRequestBody(req);

    // Validate Setup Step
    if (!/^[1-4]$/.test(req.params.step || "")) {
      throw new DetailsError(400, "Invalid business setup step");
    }

    const step = Number(req.params.step);

    let result = await findDetails(userId);

    // Create Business Setup
    if (!result) {
      if (step !== 1) {
        throw new DetailsError(409, "Please complete step 1 first");
      }

      result = createSetup(userId);
    }

    // Validate Setup Status
    if (!result.setupStatus || result.setupStatus === "completed") {
      throw new DetailsError(409, "Business setup is already completed");
    }

    if (result.setupStatus === "skipped") {
      throw new DetailsError(409, "Please resume business setup first");
    }

    // Validate Previous Steps
    for (let previous = 1; previous < step; previous++) {
      if (!result.completedSteps.includes(previous)) {
        throw new DetailsError(409, `Please complete step ${previous} first`);
      }
    }

    const existing = getDecryptedDetails(result);

    let data;

    // Step 1 - Country and Business Configuration
    if (step === 1) {
      validateImageFields(req);
      validateAllowedFields(body, configurationFields);

      const configuration = prepareConfiguration(body, existing, true);

      data = validateResult(
        validateBusinessConfiguration(configuration, existing)
      );

      // Reset Dependent Steps After Country Change
      if (
        data.countryCode &&
        existing.countryCode &&
        data.countryCode !== existing.countryCode
      ) {
        result.completedSteps = result.completedSteps.filter(
          (item) => item < 3
        );
      }
    }

    // Step 2 - Business Information
    if (step === 2) {
      validateImageFields(req, ["businessLogo"]);

      validateAllowedFields(body, businessFields);

      data = validateResult(validateBusinessInformation(body, existing));

      if (data.documentLabel && data.documentLabel !== "Custom") {
        data.customLabel = "";
      }
    }

    // Step 3 - Address and Tax Information
    if (step === 3) {
      validateImageFields(req);

      validateAllowedFields(body, addressTaxFields);

      data = validateResult(validateAddressTax(body, existing));
    }

    // Step 4 - Banking Information and Signature
    if (step === 4) {
      validateImageFields(req, ["signature"]);

      validateAllowedFields(body, bankingFields);

      data = validateResult(validateBankingInformation(body, existing));
    }

    // Apply Validated Business Information
    applyDetails(result, data);

    validateSignature(req, result);

    // Update Completed Steps
    const completedSteps = [...new Set([...result.completedSteps, step])].sort(
      (a, b) => a - b
    );

    result.completedSteps = completedSteps;
    result.setupStatus = "in_progress";

    // Find Next Incomplete Setup Step
    const nextStep = [1, 2, 3, 4].find(
      (item) => !completedSteps.includes(item)
    );

    result.currentStep = nextStep ?? TOTAL_STEPS;

    // Save Business Setup Information
    await saveDetails(req, result);

    return resp.status(200).json({
      status: true,
      message: `Step ${step} saved successfully`,

      data: {
        ...getSetupProgress(result),

        businessLogo: getImageUrl(result.businessLogo),

        signature: getImageUrl(result.signature),
      },
    });
  });
}

// POST - Skip Business Setup
// Endpoint: /details/setup/skip
async function handleSetupSkip(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    validateAllowedFields(getRequestBody(req), []);

    let result = await findDetails(userId);

    if (!result) {
      result = createSetup(userId, "skipped");
    } else if (!result.setupStatus || result.setupStatus === "completed") {
      throw new DetailsError(409, "Completed business setup cannot be skipped");
    }

    result.setupStatus = "skipped";
    result.setupSkippedAt = new Date();

    await result.save();

    return resp.status(200).json({
      status: true,
      message: "Business setup skipped successfully",
      data: getSetupProgress(result),
    });
  });
}

// POST - Resume Business Setup
// Endpoint: /details/setup/resume
async function handleSetupResume(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    validateAllowedFields(getRequestBody(req), []);

    const result = await findDetails(userId);

    if (!result) {
      throw new DetailsError(404, "Business setup not found");
    }

    if (!result.setupStatus || result.setupStatus === "completed") {
      throw new DetailsError(409, "Business setup is already completed");
    }

    result.setupStatus = "in_progress";

    await result.save();

    return resp.status(200).json({
      status: true,
      message: "Business setup resumed successfully",
      data: getSetupProgress(result),
    });
  });
}

// POST - Complete Business Setup
// Endpoint: /details/setup/complete
async function handleSetupComplete(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    const body = getRequestBody(req);

    validateAllowedFields(body, ["termsAccepted", "termsVersion"]);

    const result = await findDetails(userId);

    if (!result) {
      throw new DetailsError(404, "Business setup not found");
    }

    if (!result.setupStatus || result.setupStatus === "completed") {
      return resp.status(200).json({
        status: true,
        message: "Business setup is already completed",
        data: getSetupProgress(result),
      });
    }

    if (result.setupStatus === "skipped") {
      throw new DetailsError(409, "Please resume business setup first");
    }

    if (
      !result.completedSteps.includes(1) ||
      !result.completedSteps.includes(2)
    ) {
      throw new DetailsError(
        409,
        "Please complete required business setup steps"
      );
    }

    const existing = getDecryptedDetails(result);

    // Validate Required Business Information
    validateResult(validateBusinessConfiguration({}, existing));

    validateResult(validateBusinessInformation({}, existing));

    validateSignature(req, result);

    acceptTerms(result, body);

    // Configure Document Prefix
    const documentPrefixes = {
      Invoice: "INV",
      Bill: "BILL",
      Receipt: "REC",
    };

    if (!result.invoiceSetupCompleted) {
      result.invoicePrefix = documentPrefixes[result.documentLabel] || "INV";
    }

    // Complete Business and Invoice Setup
    const completedAt = new Date();

    result.setupStatus = "completed";
    result.currentStep = TOTAL_STEPS;

    result.completedSteps = [1, 2, 3, 4];
    result.setupCompletedAt = completedAt;

    result.invoiceSetupCompleted = true;
    result.invoiceSetupCompletedAt =
      result.invoiceSetupCompletedAt || completedAt;

    await result.save();

    return resp.status(200).json({
      status: true,
      message: "Business setup completed successfully",

      data: {
        ...getSetupProgress(result),
        businessName: result.businessName,
        documentLabel: result.documentLabel,
        invoicePrefix: result.invoicePrefix,
      },
    });
  });
}

// Validate Legacy Business Information
function validateLegacyDetails(body, existing = {}) {
  const { data, errors } = validateTextFields(body, legacyFieldLimits);

  const values = {
    ...existing,
    ...data,
  };

  if (!values.businessName) {
    errors.businessName = "Business name is required";
  }

  if (Object.hasOwn(data, "phone") && data.phone) {
    const digits = data.phone.replace(/\D/g, "");

    if (!/^\+?[\d\s()-]+$/.test(data.phone) || !/^\d{7,15}$/.test(digits)) {
      errors.phone = "Invalid phone number";
    }
  }

  if (values.email && !isValidEmail(values.email)) {
    errors.email = "Invalid email address";
  }

  const documentLabel = values.documentLabel || DEFAULT_DOCUMENT_LABEL;

  if (!documentLabels.includes(documentLabel)) {
    errors.documentLabel = "Invalid document label";
  }

  if (documentLabel === "Custom" && !values.customLabel) {
    errors.customLabel = "Custom label is required";
  }

  if (
    documentLabel !== "Custom" &&
    (Object.hasOwn(data, "documentLabel") || Object.hasOwn(data, "customLabel"))
  ) {
    data.customLabel = "";
  }

  const currency = values.defaultCurrency || DEFAULT_CURRENCY;

  if (!currencies.some((item) => item.code === currency)) {
    errors.defaultCurrency = "Invalid currency";
  }

  const language = values.invoiceLanguage || DEFAULT_LANGUAGE;

  if (!languages.some((item) => item.code === language)) {
    errors.invoiceLanguage = "Invalid invoice language";
  }

  // Validate Legacy Payment Details
  if (data.upiId && !isValidUpiId(data.upiId)) {
    errors.upiId = "Invalid UPI ID";
  }

  if (data.ifscSwiftCode) {
    data.ifscSwiftCode = data.ifscSwiftCode.toUpperCase().replace(/ /g, "");

    if (!isValidIfsc(data.ifscSwiftCode) && !isValidSwift(data.ifscSwiftCode)) {
      errors.ifscSwiftCode = "Invalid IFSC or SWIFT code";
    }
  }

  if (Object.hasOwn(data, "accountNumber")) {
    data.accountNumber = data.accountNumber.replace(/ /g, "");

    if (data.accountNumber && !/^[A-Z0-9-]{1,34}$/i.test(data.accountNumber)) {
      errors.accountNumber = "Invalid account number";
    }

    if (data.accountNumber && data.accountNumber !== existing.accountNumber) {
      const confirmation = (data.confirmAccountNumber || "").replace(/ /g, "");

      if (confirmation !== data.accountNumber) {
        errors.confirmAccountNumber =
          "Please confirm the entered account number";
      }
    }
  }

  delete data.confirmAccountNumber;

  if (Object.keys(errors).length) {
    throw new DetailsError(400, "Please check the entered information", errors);
  }

  return data;
}

// POST - Legacy Business Profile Creation
// Endpoint: /details
async function handleDetailsInsert(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    const exists = await Details.exists({ userId });

    if (exists) {
      return resp.status(409).json({
        status: false,
        message: "Business profile already exists",
        data: null,
      });
    }

    return resp.status(410).json({
      status: false,
      message: "Please create your business profile using business setup",
      data: null,
    });
  });
}

// GET - Business Profile
// Endpoint: /details
async function handleDetailsGet(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    const result = await findDetails(userId);

    if (!result) {
      throw new DetailsError(404, "Business details not found");
    }

    return resp.status(200).json({
      status: true,
      message: "Business details found",

      data: getDetailsData(result, req.query.includeBankDetails === "true"),
    });
  });
}

// PUT - Update Business Profile
// Endpoint: /details
async function handleDetailsUpdate(req, resp) {
  return handleRequest(req, resp, async (userId) => {
    const body = getRequestBody(req);

    validateImageFields(req, ["businessLogo", "signature"]);

    const result = await findDetails(userId);

    if (!result) {
      throw new DetailsError(404, "Business details not found");
    }

    const existing = getDecryptedDetails(result);

    // Preserve Legacy Profile Compatibility
    if (!result.setupStatus) {
      validateAllowedFields(body, [
        ...Object.keys(legacyFieldLimits),
        "termsAccepted",
        "termsVersion",
      ]);

      const data = validateLegacyDetails(
        pickFields(body, Object.keys(legacyFieldLimits)),
        existing
      );

      applyDetails(result, data);
    } else {
      // Require Completed Business Setup
      if (result.setupStatus !== "completed") {
        throw new DetailsError(409, "Please complete business setup first");
      }

      validateAllowedFields(body, [
        ...configurationFields,
        ...businessFields,
        ...addressTaxFields,
        ...bankingFields,
        "termsAccepted",
        "termsVersion",
      ]);

      // Update Business Configuration
      const configuration = pickFields(body, configurationFields);

      if (Object.keys(configuration).length) {
        const prepared = prepareConfiguration(configuration, existing);

        const data = validateResult(
          validateBusinessConfiguration(prepared, existing)
        );

        applyDetails(result, data);
        Object.assign(existing, data);
      }

      // Update Business Information
      const business = pickFields(body, businessFields);

      if (Object.keys(business).length) {
        const data = validateResult(
          validateBusinessInformation(business, existing)
        );

        applyDetails(result, data);
        Object.assign(existing, data);
      }

      // Update Address and Tax Information
      const addressTax = pickFields(body, addressTaxFields);

      if (Object.keys(addressTax).length) {
        const data = validateResult(validateAddressTax(addressTax, existing));

        applyDetails(result, data);
        Object.assign(existing, data);
      }

      // Update Banking Information
      const banking = pickFields(body, bankingFields);

      if (Object.keys(banking).length) {
        const data = validateResult(
          validateBankingInformation(banking, existing)
        );

        applyDetails(result, data);
      }

      validateSignature(req, result);
    }

    acceptTerms(result, body);

    await saveDetails(req, result);

    return resp.status(200).json({
      status: true,
      message: "Business details updated successfully",
    });
  });
}

// Export Controllers
module.exports = {
  handleInvoiceOptions,
  handleDetailsStatus,
  handleSetupGet,
  handleSetupStep,
  handleSetupSkip,
  handleSetupResume,
  handleSetupComplete,
  handleDetailsInsert,
  handleDetailsGet,
  handleDetailsUpdate,
  handleSetupMigrate,
};
