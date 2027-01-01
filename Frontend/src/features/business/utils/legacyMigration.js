// Imports
import {
  createBusinessConfiguration,
  createBusinessInformation,
  createAddressTax,
  createBankingInformation,
  createSavedBankInfo,
} from "./businessDefaults";

// Legacy Bank Code Configuration
const legacyBankCodeActions = ["transfer", "remove"];

// Check Legacy Business Profile
export function requiresLegacyMigration(details) {
  return details?.isLegacyProfile === true;
}

// Prepare Legacy Business Configuration
export function createMigrationConfiguration(options = {}, details = {}) {
  const configuration = createBusinessConfiguration(options, details);

  return {
    ...configuration,

    // Preserve Existing Invoice Currency
    defaultCurrency:
      details.defaultCurrency || configuration.defaultCurrency || "",

    // Require Country Review If Missing
    countryCode: details.countryCode || "",
  };
}

// Prepare Legacy Business Information
export function createMigrationBusiness(options = {}, details = {}) {
  const information = createBusinessInformation(options, details);

  return {
    ...information,

    // Preserve Existing Document Label for Review
    documentLabel: details.documentLabel || information.documentLabel,

    customLabel: details.customLabel || "",
  };
}

// Prepare Legacy Address and Tax Information
export function createMigrationAddressTax(details = {}) {
  return createAddressTax({}, details);
}

// Prepare Legacy Banking Information
export function createMigrationBanking(details = {}) {
  const banking = createBankingInformation({}, details);

  return {
    ...banking,

    // Require Bank Country Review
    bankCountryCode: details.bankCountryCode || details.countryCode || "",

    // Never Submit Masked Account Information
    accountNumber: "",
    confirmAccountNumber: "",
    iban: "",
    confirmIban: "",

    // Require Payment Visibility Review
    paymentVisibility: {
      showBankDetails: details.paymentVisibility?.showBankDetails ?? false,

      showUpiId: details.paymentVisibility?.showUpiId ?? false,

      showPaymentInstructions:
        details.paymentVisibility?.showPaymentInstructions ?? false,
    },

    showSignatureOnInvoice:
      details.showSignatureOnInvoice ?? Boolean(details.signature),
  };
}

// Prepare Existing Bank Information
export function createMigrationSavedBank(details = {}) {
  return createSavedBankInfo(details);
}

// Normalize Legacy Banking Code
export function getLegacyBankCode(details = {}) {
  return String(details.ifscSwiftCode || "")
    .trim()
    .toUpperCase()
    .replace(/\s/g, "");
}

// Validate Legacy Banking Code Review
export function validateLegacyBankCodeAction(legacyBankCode, action, banking) {
  if (!legacyBankCode) {
    return "";
  }

  if (!legacyBankCodeActions.includes(action)) {
    return "Please review the existing IFSC or SWIFT code";
  }

  if (action === "transfer") {
    const codes = [banking.ifscCode, banking.swiftCode]
      .filter((value) => typeof value === "string")
      .map((value) => value.trim().toUpperCase().replace(/\s/g, ""));

    if (!codes.includes(legacyBankCode)) {
      return "Transfer the existing code into IFSC or SWIFT";
    }
  }

  return "";
}

// Prepare Migration Request
export function createMigrationRequest({
  configuration,
  business,
  addressTax,
  banking,
  legacyBankCodeAction,
  confirmMigration,
  termsAccepted,
  termsVersion,
}) {
  return {
    configuration: {
      ...configuration,
    },

    business: {
      ...business,
    },

    addressTax: {
      ...addressTax,
    },

    banking: {
      ...banking,
    },

    legacyBankCodeAction: legacyBankCodeAction || "",

    confirmMigration: confirmMigration === true,

    termsAccepted: termsAccepted === true,

    termsVersion,
  };
}
