// Banking Field Limits
const bankingFieldLimits = {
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
const bankingPatterns = {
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

// Required Domestic Routing Fields
const domesticRoutingFields = {
  IN: ["ifscCode"],
  GB: ["sortCode"],
  US: ["routingNumber"],
  AU: ["bsbCode"],
  CA: ["institutionNumber", "transitNumber"],
};

// Payment Visibility Fields
const visibilityFields = [
  "showBankDetails",
  "showUpiId",
  "showPaymentInstructions",
];

// Normalize Banking Identifiers
function normalizeBankField(field, value) {
  const text = value.trim();

  if (
    ["accountNumber", "confirmAccountNumber"].includes(field)
  ) {
    return text.replace(/ /g, "");
  }

  if (
    ["ifscCode", "swiftCode", "iban", "confirmIban"].includes(field)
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
export function isValidIfsc(value) {
  return (
    typeof value === "string" &&
    bankingPatterns.ifscCode.test(
      normalizeBankField("ifscCode", value),
    )
  );
}

// Validate SWIFT / BIC Code
export function isValidSwift(value) {
  return (
    typeof value === "string" &&
    bankingPatterns.swiftCode.test(
      normalizeBankField("swiftCode", value),
    )
  );
}

// Validate UPI ID
export function isValidUpiId(value) {
  return (
    typeof value === "string" &&
    value.length <= 100 &&
    bankingPatterns.upiId.test(value.trim())
  );
}

// Validate Routing Number Checksum
export function isValidRoutingNumber(value) {
  if (typeof value !== "string") {
    return false;
  }

  const number = normalizeBankField(
    "routingNumber",
    value,
  );

  if (
    !/^[0-9]{9}$/.test(number) ||
    /^0{9}$/.test(number)
  ) {
    return false;
  }

  const weights = [3, 7, 1];

  const total = number
    .split("")
    .reduce((sum, digit, index) => {
      return sum + Number(digit) * weights[index % 3];
    }, 0);

  return total % 10 === 0;
}

// Validate IBAN Format and Checksum
export function isValidIban(value, countryCode) {
  if (typeof value !== "string") {
    return false;
  }

  const iban = normalizeBankField("iban", value);
  const pattern = ibanPatterns[countryCode];

  if (!pattern || !pattern.test(iban)) {
    return false;
  }

  const rearranged =
    iban.slice(4) + iban.slice(0, 4);

  const numeric = rearranged.replace(
    /[A-Z]/g,
    (letter) => String(letter.charCodeAt(0) - 55),
  );

  let remainder = 0;

  for (const digit of numeric) {
    remainder =
      (remainder * 10 + Number(digit)) % 97;
  }

  return remainder === 1;
}

// Validate Account Confirmation
function validateConfirmation(
  data,
  field,
  confirmField,
  errors,
) {
  const value = data[field] || "";
  const confirmation = data[confirmField] || "";

  if (value && !confirmation) {
    errors[confirmField] =
      "Please confirm the entered account information";

    return;
  }

  if (confirmation !== value) {
    errors[confirmField] =
      "The confirmation value does not match";
  }
}

// Validate International Banking Information
export function validateBankingInformation(
  formData,
  bankingOptions,
  savedBank = {},
  resetBankDetails = false,
) {
  const data = {};
  const errors = {};

  // Validate Bank Country
  const countryCode =
    formData.bankCountryCode || "";

  if (
    !bankingOptions ||
    bankingOptions.countryCode !== countryCode
  ) {
    return {
      status: false,
      errors: {
        bankCountryCode:
          "Please select a valid bank country",
      },
      data: null,
    };
  }

  data.bankCountryCode = countryCode;

  // Available Country-Based Fields
  const allowedFields = bankingOptions.fields.map(
    (field) => field.key,
  );

  const countryChanged = Boolean(
    savedBank.bankCountryCode &&
    savedBank.bankCountryCode !== countryCode,
  );

  // Protect Existing Account Information
  if (
    countryChanged &&
    !resetBankDetails &&
    (savedBank.hasAccountNumber || savedBank.hasIban)
  ) {
    errors.bankCountryCode =
      "Confirm replacement of saved bank details before changing country";
  }

  // Validate and Normalize Banking Fields
  for (const [field, maxLength] of Object.entries(
    bankingFieldLimits,
  )) {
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
      errors[field] =
        `Maximum ${maxLength} characters allowed`;

      continue;
    }

    // Reject Unsupported Country Fields
    if (!allowedFields.includes(field)) {
      if (text && !resetBankDetails) {
        errors.bankCountryCode =
          "Some banking fields are unsupported for the selected country";
      }

      // Only Clear Data After Explicit Confirmation
      if (
        resetBankDetails &&
        !["confirmAccountNumber", "confirmIban"].includes(field)
      ) {
        data[field] = "";
      }

      continue;
    }

    data[field] = normalizeBankField(field, text);
  }

  // Validate Bank Account Type
  if (
    data.accountType &&
    !bankingOptions.accountTypes.some(
      (type) => type.key === data.accountType,
    )
  ) {
    errors.accountType =
      "Invalid bank account type";
  }

  // Validate Banking Identifier Formats
  for (const [field, pattern] of Object.entries(
    bankingPatterns,
  )) {
    const value = data[field];

    if (value && !pattern.test(value)) {
      const label =
        bankingOptions.fields.find(
          (item) => item.key === field,
        )?.label || field;

      errors[field] ||= `Invalid ${label}`;
    }
  }

  // Validate Routing Number
  if (
    data.routingNumber &&
    !isValidRoutingNumber(data.routingNumber)
  ) {
    errors.routingNumber =
      "Invalid routing number";
  }

  // Validate IBAN
  if (
    data.iban &&
    !isValidIban(data.iban, countryCode)
  ) {
    errors.iban =
      "Invalid IBAN for the selected country";
  }

  // Validate Account Number Confirmation
  validateConfirmation(
    data,
    "accountNumber",
    "confirmAccountNumber",
    errors,
  );

  // Validate IBAN Confirmation
  validateConfirmation(
    data,
    "iban",
    "confirmIban",
    errors,
  );

  // Check Existing or Newly Entered Account Information
  const hasAccountNumber = Boolean(
    allowedFields.includes("accountNumber") &&
      (
        data.accountNumber ||
        (!resetBankDetails && savedBank.hasAccountNumber)
      ),
  );

  const hasIban = Boolean(
    allowedFields.includes("iban") &&
      (
        data.iban ||
        (!resetBankDetails && savedBank.hasIban)
      ),
  );

  // Validate Payment Visibility
  const visibility = {
    showBankDetails: false,
    showUpiId: false,
    showPaymentInstructions: false,
  };

  for (const field of visibilityFields) {
    const value = formData.paymentVisibility?.[field];

    if (typeof value !== "boolean") {
      errors[`paymentVisibility.${field}`] =
        "Invalid visibility setting";

      continue;
    }

    visibility[field] = value;
  }

  data.paymentVisibility = visibility;

  // Validate Visible Bank Details
  if (visibility.showBankDetails) {
    if (!data.accountHolderName) {
      errors.accountHolderName =
        "Account holder name is required";
    }

    if (!data.bankName) {
      errors.bankName =
        "Bank name is required";
    }

    if (!hasAccountNumber && !hasIban) {
      errors.accountNumber =
        "Account number or IBAN is required";
    }

    if (hasAccountNumber && !hasIban) {
      const requiredFields =
        domesticRoutingFields[countryCode] || [];

      for (const field of requiredFields) {
        if (!data[field]) {
          const label =
            bankingOptions.fields.find(
              (item) => item.key === field,
            )?.label || field;

          errors[field] ||= `${label} is required`;
        }
      }
    }
  }

  // Validate UPI Visibility
  if (visibility.showUpiId) {
    if (
      !bankingOptions.supportsUpi ||
      !isValidUpiId(data.upiId)
    ) {
      errors.upiId =
        "A valid supported UPI ID is required";
    }
  }

  // Validate Payment Instructions
  if (
    visibility.showPaymentInstructions &&
    !data.paymentInstructions
  ) {
    errors.paymentInstructions =
      "Please enter payment instructions";
  }

  // Validate Signature Visibility
  if (
    typeof formData.showSignatureOnInvoice !== "boolean"
  ) {
    errors.showSignatureOnInvoice =
      "Invalid signature visibility";
  } else {
    data.showSignatureOnInvoice =
      formData.showSignatureOnInvoice;
  }

  // Preserve Existing Private Account Values
  if (!resetBankDetails && !data.accountNumber) {
    delete data.accountNumber;
    delete data.confirmAccountNumber;
  }

  if (!resetBankDetails && !data.iban) {
    delete data.iban;
    delete data.confirmIban;
  }

  const status = Object.keys(errors).length === 0;

  return {
    status,
    errors,
    data: status ? data : null,
  };
}