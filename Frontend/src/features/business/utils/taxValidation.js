// Address and Tax Field Limits
const fieldLimits = {
  address: 250,
  addressLine2: 250,
  city: 100,
  state: 100,
  postalCode: 20,
  taxIdType: 30,
  taxType: 30,
  taxLabel: 50,
  taxNumber: 64,
  taxRegistrationStatus: 30,
  defaultTaxMode: 20,
  defaultTaxPricing: 20,
};

// Country-Specific Postal Code Patterns
const postalCodePatterns = {
  IN: /^[1-9][0-9]{5}$/,
  US: /^[0-9]{5}(-[0-9]{4})?$/,
  GB: /^(GIR0AA|[A-Z]{1,2}[0-9][0-9A-Z]?[0-9][A-Z]{2})$/,
  CA: /^[A-Z][0-9][A-Z][0-9][A-Z][0-9]$/,
  AU: /^[0-9]{4}$/,
  DE: /^[0-9]{5}$/,
  FR: /^[0-9]{5}$/,
};

// Tax Identification Patterns
const taxIdPatterns = {
  gstin: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  trn: /^[0-9]{15}$/,
  ein: /^[0-9]{2}-?[0-9]{7}$/,
  abn: /^[0-9]{11}$/,
  bn: /^[0-9]{9}$/,
  "gst-hst": /^[0-9]{9}RT[0-9]{4}$/,
};

// Country-Specific VAT Patterns
const vatPatterns = {
  GB: /^(?:(?:GB|XI)?[0-9]{9}(?:[0-9]{3})?|(?:GB)?(?:GD|HA)[0-9]{3})$/,
  DE: /^(?:DE)?[0-9]{9}$/,
  FR: /^(?:FR)?[0-9A-HJ-NP-Z]{2}[0-9]{9}$/,
};

// Validate Selected Option
function hasOption(options, value) {
  return (
    Array.isArray(options) &&
    options.some((item) => item.key === value)
  );
}

// Validate Postal Code
function isValidPostalCode(postalCode, countryCode) {
  if (!postalCode) return true;

  let value = postalCode.trim().toUpperCase();

  if (["GB", "CA"].includes(countryCode)) {
    value = value.replace(/ /g, "");
  }

  const pattern = postalCodePatterns[countryCode];

  if (pattern) {
    return pattern.test(value);
  }

  return /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u.test(value);
}

// Validate Tax Identification Number
function isValidTaxNumber(
  taxNumber,
  taxIdType,
  countryCode,
) {
  if (!taxNumber) return true;

  const value = taxNumber
    .trim()
    .toUpperCase()
    .replace(/ /g, "");

  if (taxIdType === "vat") {
    const pattern = vatPatterns[countryCode];

    return Boolean(pattern && pattern.test(value));
  }

  const pattern = taxIdPatterns[taxIdType];

  if (pattern) {
    return pattern.test(value);
  }

  return /^[\p{L}\p{N}][\p{L}\p{N} ./_-]*$/u.test(
    taxNumber,
  );
}

// Validate Address and Tax Information
export function validateAddressTax(
  formData,
  countryCode,
  taxOptions,
) {
  const data = {};
  const errors = {};

  // Validate Country Configuration
  if (
    !countryCode ||
    !taxOptions ||
    taxOptions.countryCode !== countryCode
  ) {
    return {
      status: false,
      errors: {
        countryCode: "Unable to load country tax options",
      },
      data: null,
    };
  }

  // Validate Text Fields
  for (const [field, maxLength] of Object.entries(fieldLimits)) {
    const value = formData[field] ?? "";

    if (typeof value !== "string") {
      errors[field] = "Invalid field value";
      continue;
    }

    if (/[\u0000-\u001F\u007F]/.test(value)) {
      errors[field] = "Invalid characters";
      continue;
    }

    const text = value.trim();

    if (text.length > maxLength) {
      errors[field] = `Maximum ${maxLength} characters allowed`;
      continue;
    }

    data[field] = text;
  }

  // Validate Postal Code
  if (!isValidPostalCode(data.postalCode, countryCode)) {
    errors.postalCode =
      "Invalid postal code for the selected country";
  }

  // Validate Tax Identification Type
  if (
    data.taxIdType &&
    !hasOption(taxOptions.taxIdTypes, data.taxIdType)
  ) {
    errors.taxIdType = "Invalid tax identification type";
  }

  // Validate Tax Number
  if (data.taxNumber) {
    if (!data.taxIdType) {
      errors.taxIdType =
        "Please select a tax identification type";
    } else if (
      !isValidTaxNumber(
        data.taxNumber,
        data.taxIdType,
        countryCode,
      )
    ) {
      errors.taxNumber =
        "Invalid tax identification number";
    }
  }

  // Configure Tax Label
  if (data.taxIdType === "custom") {
    if (data.taxNumber && !data.taxLabel) {
      errors.taxLabel = "Please enter a custom tax label";
    }
  } else {
    const identifier = taxOptions.taxIdTypes.find(
      (item) => item.key === data.taxIdType,
    );

    data.taxLabel = identifier?.name || "";
  }

  // Validate Tax Type
  if (
    data.taxType &&
    !hasOption(taxOptions.taxTypes, data.taxType)
  ) {
    errors.taxType =
      "Invalid tax type for the selected country";
  }

  // Validate Tax Registration Status
  if (
    !hasOption(
      taxOptions.taxRegistrationStatuses,
      data.taxRegistrationStatus,
    )
  ) {
    errors.taxRegistrationStatus =
      "Please select a valid registration status";
  }

  // Validate Tax Calculation Mode
  if (
    !hasOption(
      taxOptions.taxModes,
      data.defaultTaxMode,
    )
  ) {
    errors.defaultTaxMode =
      "Invalid tax calculation mode";
  }

  // Validate Tax Pricing
  if (
    !hasOption(
      taxOptions.taxPricingOptions,
      data.defaultTaxPricing,
    )
  ) {
    errors.defaultTaxPricing =
      "Invalid tax pricing option";
  }

  // Validate Existing GST Calculation Settings
  if (
    countryCode === "IN" &&
    ["cgst-sgst", "igst"].includes(data.defaultTaxMode)
  ) {
    if (data.taxRegistrationStatus !== "registered") {
      errors.taxRegistrationStatus =
        "Select GST registered status before enabling GST";
    }

    if (data.taxType !== "gst") {
      errors.taxType = "Select GST as the tax type";
    }

    if (data.taxIdType !== "gstin") {
      errors.taxIdType = "Select GSTIN";
    }

    if (
      !data.taxNumber ||
      !isValidTaxNumber(
        data.taxNumber,
        "gstin",
        countryCode,
      )
    ) {
      errors.taxNumber = "A valid GSTIN format is required";
    }
  }

  const status = Object.keys(errors).length === 0;

  return {
    status,
    errors,
    data: status ? data : null,
  };
}