const {
  parsePhoneNumberFromString,
  isSupportedCountry,
} = require("libphonenumber-js/max");
const {
  currencies,
  languages,
  appLanguages,
  setupDocumentLabels,
  documentLabels,
  DEFAULT_DOCUMENT_LABEL,
} = require("../constants/invoiceOptions");
const { getCountry } = require("../constants/countries");
const { getBusinessType } = require("../constants/businessTypes");

// Business Configuration Fields
const configurationFields = {
  countryCode: 2,
  businessType: 60,
  defaultCurrency: 3,
  displayCurrency: 3,
  appLanguage: 10,
  invoiceLanguage: 10,
  locale: 50,
  dateFormat: 20,
  invoicePaperSize: 10,
};

// Business Information Fields
const informationFields = {
  businessName: 150,
  ownerName: 150,
  phoneCountryCode: 2,
  phone: 40,
  email: 254,
  website: 500,
  documentLabel: 30,
};

// Validate Request Body
function validateTextFields(body, fieldLimits) {
  const data = {};
  const errors = {};

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(body))
  ) {
    return {
      data,
      errors: {
        body: "Invalid request body",
      },
    };
  }

  for (const field of Object.keys(body)) {
    if (!Object.hasOwn(fieldLimits, field)) {
      errors.body = "Request contains unsupported fields";
      continue;
    }

    const value = body[field];

    if (typeof value !== "string") {
      errors[field] = "Invalid field value";
      continue;
    }

    if (/[\u0000-\u001F\u007F]/.test(value)) {
      errors[field] = "Invalid characters";
      continue;
    }

    const text = value.trim();

    if (text.length > fieldLimits[field]) {
      errors[field] =
        `Maximum ${fieldLimits[field]} characters allowed`;

      continue;
    }

    data[field] = text;
  }

  return { data, errors };
}

// Get Updated or Existing Field Value
function getFieldValue(data, existing, field) {
  return Object.hasOwn(data, field)
    ? data[field]
    : existing[field] ?? "";
}

// Return Validation Result
function validationResult(data, errors) {
  if (Object.keys(errors).length > 0) {
    return {
      status: false,
      message: "Please check the entered information",
      errors,
      data: null,
    };
  }

  return {
    status: true,
    data,
  };
}

// Validate Business Configuration
function validateBusinessConfiguration(body, existing = {}) {
  const { data, errors } = validateTextFields(
    body,
    configurationFields,
  );

  // Normalize Configuration Values
  for (const field of [
    "countryCode",
    "defaultCurrency",
    "displayCurrency",
  ]) {
    if (Object.hasOwn(data, field)) {
      data[field] = data[field].toUpperCase();
    }
  }

  for (const field of [
    "businessType",
    "appLanguage",
    "invoiceLanguage",
  ]) {
    if (Object.hasOwn(data, field)) {
      data[field] = data[field].toLowerCase();
    }
  }

  // Validate Country
  const countryCode = getFieldValue(
    data,
    existing,
    "countryCode",
  );

  const country = getCountry(countryCode);

  if (!country) {
    errors.countryCode ||= "Please select a valid country";
  }

  // Validate Business Type
  const businessType = getFieldValue(
    data,
    existing,
    "businessType",
  );

  if (!getBusinessType(businessType)) {
    errors.businessType ||= "Please select a valid business type";
  }

  // Validate Default Currency
  const defaultCurrency = getFieldValue(
    data,
    existing,
    "defaultCurrency",
  );

  if (
    !currencies.some(
      (currency) => currency.code === defaultCurrency,
    )
  ) {
    errors.defaultCurrency ||= "Please select a valid currency";
  }

  // Validate Display Currency
  const displayCurrency = getFieldValue(
    data,
    existing,
    "displayCurrency",
  );

  if (
    displayCurrency &&
    !currencies.some(
      (currency) => currency.code === displayCurrency,
    )
  ) {
    errors.displayCurrency ||= "Invalid display currency";
  }

  // Validate Application Language
  const appLanguage = getFieldValue(
    data,
    existing,
    "appLanguage",
  );

  if (
    appLanguage &&
    !appLanguages.some(
      (language) => language.code === appLanguage,
    )
  ) {
    errors.appLanguage ||= "Invalid application language";
  }

  // Validate Invoice Language
  const invoiceLanguage = getFieldValue(
    data,
    existing,
    "invoiceLanguage",
  );

  if (
    invoiceLanguage &&
    !languages.some(
      (language) => language.code === invoiceLanguage,
    )
  ) {
    errors.invoiceLanguage ||= "Invalid invoice language";
  }

  // Validate Date Format
  const dateFormat = getFieldValue(
    data,
    existing,
    "dateFormat",
  );

  const dateFormats = [
    "locale",
    "DD/MM/YYYY",
    "MM/DD/YYYY",
    "YYYY-MM-DD",
  ];

  if (dateFormat && !dateFormats.includes(dateFormat)) {
    errors.dateFormat ||= "Invalid date format";
  }

  // Validate Paper Size
  const paperSize = getFieldValue(
    data,
    existing,
    "invoicePaperSize",
  );

  if (
    paperSize &&
    !["A4", "58mm", "80mm"].includes(paperSize)
  ) {
    errors.invoicePaperSize ||= "Invalid paper size";
  }

  // Validate Locale
  if (data.locale) {
    try {
      const locale = Intl.getCanonicalLocales(data.locale)[0];

      if (
        !Intl.NumberFormat.supportedLocalesOf([locale]).length
      ) {
        errors.locale = "Unsupported regional locale";
      } else {
        data.locale = locale;
      }
    } catch {
      errors.locale = "Invalid regional locale";
    }
  }

  // Configure Country Defaults
  if (country) {
    if (Object.hasOwn(data, "countryCode")) {
      data.country = country.name;
    }

    if (!appLanguage) {
      data.appLanguage = country.appLanguage;
    }

    if (!invoiceLanguage) {
      data.invoiceLanguage = country.invoiceLanguage;
    }

    if (!getFieldValue(data, existing, "locale")) {
      data.locale =
        `${appLanguage || country.appLanguage}-${country.code}`;
    }

    if (!dateFormat) {
      data.dateFormat = "locale";
    }

    if (!paperSize) {
      data.invoicePaperSize = country.paperSize;
    }
  }

  return validationResult(data, errors);
}

// Validate Email Address
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Validate Website URL
function isValidWebsite(website) {
  try {
    const url = new URL(website);

    return (
      ["http:", "https:"].includes(url.protocol) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

// Validate International Phone Number
function validatePhone(phone, countryCode) {
  if (!phone) {
    return {
      status: true,
      phone: "",
      countryCode: countryCode || "",
    };
  }

  if (
    countryCode &&
    !isSupportedCountry(countryCode)
  ) {
    return {
      status: false,
      message: "Invalid phone country code",
    };
  }

  const phoneNumber = parsePhoneNumberFromString(phone, {
    defaultCountry: countryCode || undefined,
    extract: false,
  });

  if (!phoneNumber || !phoneNumber.isValid()) {
    return {
      status: false,
      message: "Please enter a valid phone number",
    };
  }

  if (phoneNumber.ext) {
    return {
      status: false,
      message: "Phone extensions are not supported",
    };
  }

  if (
    countryCode &&
    phoneNumber.country &&
    phoneNumber.country !== countryCode
  ) {
    return {
      status: false,
      message: "Phone number does not match the selected country",
    };
  }

  return {
    status: true,
    phone: phoneNumber.number,
    countryCode: phoneNumber.country || countryCode || "",
  };
}

// Validate Business Information
function validateBusinessInformation(body, existing = {}) {
  const { data, errors } = validateTextFields(
    body,
    informationFields,
  );

  // Validate Business Name
  const businessName = getFieldValue(
    data,
    existing,
    "businessName",
  );

  if (!businessName) {
    errors.businessName ||= "Business name is required";
  }

  // Validate Email
  const email = getFieldValue(
    data,
    existing,
    "email",
  );

  if (email && !isValidEmail(email)) {
    errors.email ||= "Invalid email address";
  }

  // Validate Website
  const website = getFieldValue(
    data,
    existing,
    "website",
  );

  if (website && !isValidWebsite(website)) {
    errors.website ||=
      "Enter a valid website URL starting with https:// or http://";
  }

  // Validate Document Type
  const documentLabel = getFieldValue(
    data,
    existing,
    "documentLabel",
  ) || DEFAULT_DOCUMENT_LABEL;

  const allowedDocumentLabels = Object.hasOwn(
    data,
    "documentLabel",
  )
    ? setupDocumentLabels
    : documentLabels;

  if (!allowedDocumentLabels.includes(documentLabel)) {
    errors.documentLabel ||= "Invalid document type";
  }

  if (!existing.documentLabel && !data.documentLabel) {
    data.documentLabel = DEFAULT_DOCUMENT_LABEL;
  }

  // Validate Phone Country
  if (Object.hasOwn(data, "phoneCountryCode")) {
    data.phoneCountryCode =
      data.phoneCountryCode.toUpperCase();
  }

  const selectedPhoneCountry = getFieldValue(
    data,
    existing,
    "phoneCountryCode",
  );

  if (
    selectedPhoneCountry &&
    !isSupportedCountry(selectedPhoneCountry)
  ) {
    errors.phoneCountryCode ||= "Invalid phone country";
  }

  // Validate Optional Phone Number
  const phone = getFieldValue(
    data,
    existing,
    "phone",
  );

  const phoneCountryCode =
    selectedPhoneCountry ||
    (phone.startsWith("+") ? "" : existing.countryCode) ||
    "";

  if (
    Object.hasOwn(data, "phone") ||
    Object.hasOwn(data, "phoneCountryCode")
  ) {
    const phoneValidation = validatePhone(
      phone,
      phoneCountryCode,
    );

    if (!phoneValidation.status) {
      errors.phone ||= phoneValidation.message;
    } else {
      data.phone = phoneValidation.phone;
      data.phoneCountryCode = phoneValidation.countryCode;
    }
  }

  return validationResult(data, errors);
}

// Export Business Validation
module.exports = {
  validateTextFields,
  getFieldValue,
  validationResult,
  validateBusinessConfiguration,
  validateBusinessInformation,
  validatePhone,
  isValidEmail,
  isValidWebsite,
};