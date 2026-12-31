// Imports
const { getCountry } = require("./countries");

// Account Type Options
const accountTypes = [
  { key: "savings", name: "Savings Account" },
  { key: "current", name: "Current Account" },
  { key: "checking", name: "Checking Account" },
  { key: "other", name: "Other Account" },
];

// Banking Field Configuration
const bankingFields = [
  {
    key: "accountHolderName",
    label: "Account Holder Name",
    type: "text",
    private: true,
  },
  {
    key: "bankName",
    label: "Bank Name",
    type: "text",
    private: true,
  },
  {
    key: "branchName",
    label: "Branch Name",
    type: "text",
    private: true,
  },
  {
    key: "accountType",
    label: "Account Type",
    type: "select",
    private: true,
  },
  {
    key: "accountNumber",
    label: "Account Number",
    type: "text",
    private: true,
  },
  {
    key: "confirmAccountNumber",
    label: "Confirm Account Number",
    type: "text",
    private: true,
    transient: true,
  },
  {
    key: "ifscCode",
    label: "IFSC Code",
    type: "text",
    private: true,
  },
  {
    key: "swiftCode",
    label: "SWIFT / BIC Code",
    type: "text",
    private: true,
  },
  {
    key: "iban",
    label: "IBAN",
    type: "text",
    private: true,
  },
  {
    key: "confirmIban",
    label: "Confirm IBAN",
    type: "text",
    private: true,
    transient: true,
  },
  {
    key: "routingNumber",
    label: "Routing Number",
    type: "text",
    private: true,
  },
  {
    key: "sortCode",
    label: "Sort Code",
    type: "text",
    private: true,
  },
  {
    key: "bsbCode",
    label: "BSB Code",
    type: "text",
    private: true,
  },
  {
    key: "institutionNumber",
    label: "Institution Number",
    type: "text",
    private: true,
  },
  {
    key: "transitNumber",
    label: "Transit Number",
    type: "text",
    private: true,
  },
  {
    key: "upiId",
    label: "UPI ID",
    type: "text",
    private: true,
  },
  {
    key: "paymentInstructions",
    label: "Payment Instructions",
    type: "textarea",
    private: true,
  },
];

// Common Banking Fields
const commonBankingFields = [
  "accountHolderName",
  "bankName",
  "branchName",
  "accountType",
];

// Account Number Fields
const accountNumberFields = [
  "accountNumber",
  "confirmAccountNumber",
];

// IBAN Fields
const ibanFields = [
  "iban",
  "confirmIban",
];

// Country Banking Configuration
const countryBankingConfigurations = {
  IN: {
    fieldKeys: [
      ...accountNumberFields,
      "ifscCode",
      "swiftCode",
      "upiId",
    ],
    accountTypeKeys: ["savings", "current", "other"],
    supportsUpi: true,
  },

  GB: {
    fieldKeys: [
      ...accountNumberFields,
      "sortCode",
      ...ibanFields,
      "swiftCode",
    ],
    accountTypeKeys: ["savings", "current", "other"],
    supportsUpi: false,
  },

  US: {
    fieldKeys: [
      ...accountNumberFields,
      "routingNumber",
      "swiftCode",
    ],
    accountTypeKeys: ["savings", "checking", "other"],
    supportsUpi: false,
  },

  AU: {
    fieldKeys: [
      ...accountNumberFields,
      "bsbCode",
      "swiftCode",
    ],
    accountTypeKeys: ["savings", "current", "other"],
    supportsUpi: false,
  },

  CA: {
    fieldKeys: [
      ...accountNumberFields,
      "institutionNumber",
      "transitNumber",
      "swiftCode",
    ],
    accountTypeKeys: ["savings", "checking", "other"],
    supportsUpi: false,
  },

  AE: {
    fieldKeys: [
      ...accountNumberFields,
      ...ibanFields,
      "swiftCode",
    ],
    accountTypeKeys: ["savings", "current", "other"],
    supportsUpi: false,
  },

  DE: {
    fieldKeys: [
      ...ibanFields,
      "swiftCode",
    ],
    accountTypeKeys: ["current", "savings", "other"],
    supportsUpi: false,
  },

  FR: {
    fieldKeys: [
      ...ibanFields,
      "swiftCode",
    ],
    accountTypeKeys: ["current", "savings", "other"],
    supportsUpi: false,
  },
};

// Default Banking Configuration
const defaultBankingConfiguration = {
  fieldKeys: [
    ...accountNumberFields,
    "swiftCode",
  ],
  accountTypeKeys: ["other", "savings", "current", "checking"],
  supportsUpi: false,
};

// Default Invoice Payment Visibility
const defaultPaymentVisibility = {
  showBankDetails: false,
  showUpiId: false,
  showPaymentInstructions: false,
};

// Get Banking Field
function getBankingField(key) {
  if (typeof key !== "string") {
    return null;
  }

  return (
    bankingFields.find(
      (field) => field.key === key,
    ) || null
  );
}

// Get Country Banking Configuration
function getBankingOptions(countryCode) {
  const country = getCountry(countryCode);

  if (!country) {
    return null;
  }

  const configuration =
    countryBankingConfigurations[country.code] ||
    defaultBankingConfiguration;

  const fieldKeys = [
    ...commonBankingFields,
    ...configuration.fieldKeys,
    "paymentInstructions",
  ];

  const fields = fieldKeys
    .map((key) => getBankingField(key))
    .filter(Boolean);

  const availableAccountTypes = accountTypes.filter(
    (item) => configuration.accountTypeKeys.includes(item.key),
  );

  return {
    countryCode: country.code,
    countryName: country.name,
    fields,
    accountTypes: availableAccountTypes,

    supportsUpi: configuration.supportsUpi,
    bankingDetailsRequired: false,

    paymentVisibility: {
      ...defaultPaymentVisibility,
    },
  };
}

// Validate Country Banking Field
function isValidBankingField(countryCode, fieldKey) {
  const configuration = getBankingOptions(countryCode);

  if (!configuration) {
    return false;
  }

  return configuration.fields.some(
    (field) => field.key === fieldKey,
  );
}

// Export Banking Configuration
module.exports = {
  accountTypes,
  bankingFields,
  countryBankingConfigurations,
  defaultPaymentVisibility,
  getBankingField,
  getBankingOptions,
  isValidBankingField,
};