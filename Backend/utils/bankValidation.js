// This file will handle Step 4 — Getting Paid validation.
const {
  getBankingOptions,
  defaultPaymentVisibility,
} = require("../constants/bankingOptions");
const {
  validateTextFields,
  getFieldValue,
  validationResult,
} = require("./businessValidation");

// Banking Field Limits
const bankFieldLimits = {
  bankCountryCode: 2,
  accountHolderName: 150,
  bankName: 150,
  branchName: 150,
  accountType: 30,
  accountNumber: 34,
  confirmAccountNumber: 34,
  ifscCode: 20,
  swiftCode: 20,
  iban: 50,
  confirmIban: 50,
  routingNumber: 20,
  sortCode: 20,
  bsbCode: 20,
  institutionNumber: 10,
  transitNumber: 10,
  upiId: 100,
  paymentInstructions: 500,
};

// Banking Identifier Patterns
const bankPatterns = {
  accountNumber: /^[A-Z0-9-]{1,34}$/i,
  ifscCode: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  swiftCode: /^[A-Z0-9]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/,
  sortCode: /^[0-9]{6}$/,
  bsbCode: /^[0-9]{6}$/,
  institutionNumber: /^[0-9]{3}$/,
  transitNumber: /^[0-9]{5}$/,
  upiId: /^[A-Z0-9][A-Z0-9._-]*@[A-Z0-9][A-Z0-9.-]*$/i,
};

// Country-Specific IBAN Patterns
const ibanPatterns = {
  GB: /^GB[0-9]{2}[A-Z]{4}[0-9]{14}$/,
  AE: /^AE[0-9]{21}$/,
  DE: /^DE[0-9]{20}$/,
  FR: /^FR[0-9]{12}[A-Z0-9]{11}[0-9]{2}$/,
};

// Domestic Routing Fields
const domesticRoutingFields = {
  IN: ["ifscCode"],
  GB: ["sortCode"],
  US: ["routingNumber"],
  AU: ["bsbCode"],
  CA: ["institutionNumber", "transitNumber"],
};

// Normalize Banking Identifiers
function normalizeBankField(field, value) {
  if (typeof value !== "string") {
    return "";
  }

  const text = value.trim();

  if (
    [
      "accountNumber",
      "confirmAccountNumber",
    ].includes(field)
  ) {
    return text.replace(/ /g, "");
  }

  if (
    [
      "ifscCode",
      "swiftCode",
      "iban",
      "confirmIban",
    ].includes(field)
  ) {
    return text.toUpperCase().replace(/ /g, "");
  }

  if (
    [
      "routingNumber",
      "sortCode",
      "bsbCode",
      "institutionNumber",
      "transitNumber",
    ].includes(field)
  ) {
    return text.replace(/[ -]/g, "");
  }

  return text;
}

// Validate IFSC Code
function isValidIfsc(code) {
  return (
    typeof code === "string" &&
    bankPatterns.ifscCode.test(
      normalizeBankField("ifscCode", code),
    )
  );
}

// Validate SWIFT / BIC Code
function isValidSwift(code) {
  return (
    typeof code === "string" &&
    bankPatterns.swiftCode.test(
      normalizeBankField("swiftCode", code),
    )
  );
}

// Validate Routing Number Checksum
function isValidRoutingNumber(routingNumber) {
  if (typeof routingNumber !== "string") {
    return false;
  }

  const value = normalizeBankField(
    "routingNumber",
    routingNumber,
  );

  if (
    !/^[0-9]{9}$/.test(value) ||
    /^0{9}$/.test(value)
  ) {
    return false;
  }

  const weights = [3, 7, 1];

  const total = value
    .split("")
    .reduce((sum, digit, index) => {
      return sum + Number(digit) * weights[index % 3];
    }, 0);

  return total % 10 === 0;
}

// Validate IBAN Format and Checksum
function isValidIban(iban, countryCode) {
  if (
    typeof iban !== "string" ||
    typeof countryCode !== "string"
  ) {
    return false;
  }

  const value = normalizeBankField("iban", iban);

  const country = countryCode.trim().toUpperCase();
  const pattern = ibanPatterns[country];

  if (!pattern || !pattern.test(value)) {
    return false;
  }

  const rearranged = value.slice(4) + value.slice(0, 4);

  const numeric = rearranged.replace(/[A-Z]/g, (letter) =>
    String(letter.charCodeAt(0) - 55),
  );

  let remainder = 0;

  for (const digit of numeric) {
    remainder = (remainder * 10 + Number(digit)) % 97;
  }

  return remainder === 1;
}

// Validate UPI ID Format
function isValidUpiId(upiId) {
  return (
    typeof upiId === "string" &&
    upiId.length <= 100 &&
    bankPatterns.upiId.test(upiId.trim())
  );
}

// Validate Payment Visibility
function validatePaymentVisibility(value, existing = {}) {
  const errors = {};

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  ) {
    return {
      status: false,
      errors: {
        paymentVisibility: "Invalid payment visibility settings",
      },
    };
  }

  const data = {};

  for (const field of Object.keys(defaultPaymentVisibility)) {
    data[field] =
      typeof existing[field] === "boolean"
        ? existing[field]
        : defaultPaymentVisibility[field];
  }

  for (const field of Object.keys(value)) {
    if (!Object.hasOwn(defaultPaymentVisibility, field)) {
      errors.paymentVisibility =
        "Unsupported payment visibility field";

      continue;
    }

    if (typeof value[field] !== "boolean") {
      errors[`paymentVisibility.${field}`] =
        "Expected a boolean value";

      continue;
    }

    data[field] = value[field];
  }

  return validationResult(data, errors);
}

// Validate Account Number Confirmation
function validateConfirmation(
  data,
  existing,
  field,
  confirmField,
  countryChanged,
  errors,
) {
  const value = normalizeBankField(
    field,
    getFieldValue(data, existing, field),
  );

  const previousValue = normalizeBankField(
    field,
    existing[field] || "",
  );

  const isChanged =
    value !== previousValue || countryChanged;

  const hasConfirmation = Object.hasOwn(
    data,
    confirmField,
  );

  const confirmation = normalizeBankField(
    confirmField,
    data[confirmField] || "",
  );

  if (value && isChanged && !confirmation) {
    errors[confirmField] =
      "Please confirm the entered account information";
  } else if (
    hasConfirmation &&
    confirmation !== value
  ) {
    errors[confirmField] =
      "The confirmation value does not match";
  }

  // Never Return Confirmation Fields for Database Storage
  delete data[confirmField];
}

// Validate International Banking Information
function validateBankingInformation(body, existing = {}) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(body))
  ) {
    return validationResult({}, {
      body: "Invalid request body",
    });
  }

  const {
    paymentVisibility,
    showSignatureOnInvoice,
    ...bankData
  } = body;

  const { data, errors } = validateTextFields(
    bankData,
    bankFieldLimits,
  );

  // Validate Signature Visibility
  if (Object.hasOwn(body, "showSignatureOnInvoice")) {
    if (typeof showSignatureOnInvoice !== "boolean") {
      errors.showSignatureOnInvoice =
        "Expected a boolean value";
    } else {
      data.showSignatureOnInvoice = showSignatureOnInvoice;
    }
  }

  // Allow Skipping Optional Banking Information
  const hasBankChanges =
    Object.keys(bankData).length > 0 ||
    Object.hasOwn(body, "paymentVisibility");

  if (!hasBankChanges) {
    return validationResult(data, errors);
  }

  // Validate Bank Country
  const countryCode = (
    getFieldValue(data, existing, "bankCountryCode") ||
    existing.countryCode ||
    ""
  ).toUpperCase();

  const configuration = getBankingOptions(countryCode);

  if (!configuration) {
    errors.bankCountryCode =
      "Please select a valid bank country";

    return validationResult(data, errors);
  }

  data.bankCountryCode = countryCode;

  const countryChanged = Boolean(
    existing.bankCountryCode &&
    existing.bankCountryCode !== countryCode,
  );

  // Validate Country-Specific Fields
  const allowedFields = configuration.fields.map(
    (field) => field.key,
  );

  for (const field of Object.keys(bankFieldLimits)) {
    if (
      [
        "bankCountryCode",
        "confirmAccountNumber",
        "confirmIban",
      ].includes(field)
    ) {
      continue;
    }

    const value = getFieldValue(
      data,
      existing,
      field,
    );

    if (
      value &&
      !allowedFields.includes(field)
    ) {
      errors[field] =
        "This banking field is unsupported for the selected country";
    }
  }

  // Normalize Submitted Bank Details
  for (const field of Object.keys(data)) {
    if (Object.hasOwn(bankFieldLimits, field)) {
      data[field] = normalizeBankField(
        field,
        data[field],
      );
    }
  }

  // Validate Account Type
  const accountType = getFieldValue(
    data,
    existing,
    "accountType",
  );

  if (
    accountType &&
    !configuration.accountTypes.some(
      (item) => item.key === accountType,
    )
  ) {
    errors.accountType ||= "Invalid bank account type";
  }

  // Validate Optional Banking Identifiers
  for (const [field, pattern] of Object.entries(bankPatterns)) {
    const value = normalizeBankField(
      field,
      getFieldValue(data, existing, field),
    );

    if (value && !pattern.test(value)) {
      const label =
        configuration.fields.find(
          (item) => item.key === field,
        )?.label || field;

      errors[field] ||= `Invalid ${label}`;
    }
  }

  // Validate Routing Number
  const routingNumber = getFieldValue(
    data,
    existing,
    "routingNumber",
  );

  if (
    routingNumber &&
    !isValidRoutingNumber(routingNumber)
  ) {
    errors.routingNumber ||= "Invalid routing number";
  }

  // Validate IBAN
  const iban = getFieldValue(
    data,
    existing,
    "iban",
  );

  if (
    iban &&
    !isValidIban(iban, countryCode)
  ) {
    errors.iban ||= "Invalid IBAN for the selected country";
  }

  // Confirm Account Number
  validateConfirmation(
    data,
    existing,
    "accountNumber",
    "confirmAccountNumber",
    countryChanged,
    errors,
  );

  // Confirm IBAN
  validateConfirmation(
    data,
    existing,
    "iban",
    "confirmIban",
    countryChanged,
    errors,
  );

  // Validate Payment Visibility
  let visibility = {
    ...defaultPaymentVisibility,
    ...(existing.paymentVisibility || {}),
  };

  if (Object.hasOwn(body, "paymentVisibility")) {
    const visibilityValidation = validatePaymentVisibility(
      paymentVisibility,
      existing.paymentVisibility,
    );

    if (!visibilityValidation.status) {
      Object.assign(
        errors,
        visibilityValidation.errors,
      );
    } else {
      visibility = visibilityValidation.data;
      data.paymentVisibility = visibility;
    }
  }

  // Validate Bank Details Before Invoice Display
  if (visibility.showBankDetails) {
    const accountHolderName = getFieldValue(
      data,
      existing,
      "accountHolderName",
    );

    const bankName = getFieldValue(
      data,
      existing,
      "bankName",
    );

    const accountNumber = getFieldValue(
      data,
      existing,
      "accountNumber",
    );

    if (!accountHolderName) {
      errors.accountHolderName ||= "Account holder name is required";
    }

    if (!bankName) {
      errors.bankName ||= "Bank name is required";
    }

    if (!accountNumber && !iban) {
      errors.accountNumber ||= "Account number or IBAN is required";
    }

    if (accountNumber && !iban) {
      const requiredFields =
        domesticRoutingFields[countryCode] || [];

      for (const field of requiredFields) {
        if (!getFieldValue(data, existing, field)) {
          const label =
            configuration.fields.find(
              (item) => item.key === field,
            )?.label || field;

          errors[field] ||= `${label} is required`;
        }
      }
    }
  }

  // Validate UPI Visibility
  if (visibility.showUpiId) {
    const upiId = getFieldValue(
      data,
      existing,
      "upiId",
    );

    if (
      !configuration.supportsUpi ||
      !isValidUpiId(upiId)
    ) {
      errors.upiId ||=
        "A supported UPI ID is required before displaying it";
    }
  }

  // Validate Payment Instructions
  if (
    visibility.showPaymentInstructions &&
    !getFieldValue(data, existing, "paymentInstructions")
  ) {
    errors.paymentInstructions ||=
      "Please enter payment instructions";
  }

  return validationResult(data, errors);
}

// Mask Private Banking Information
function maskAccountNumber(accountNumber) {
  if (
    typeof accountNumber !== "string" ||
    !accountNumber
  ) {
    return "";
  }

  if (accountNumber.length <= 4) {
    return "*".repeat(accountNumber.length);
  }

  return `****${accountNumber.slice(-4)}`;
}
module.exports = {
  isValidIfsc,
  isValidSwift,
  isValidRoutingNumber,
  isValidIban,
  isValidUpiId,
  validatePaymentVisibility,
  validateBankingInformation,
  maskAccountNumber,
};