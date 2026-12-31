// Supported Regional Preferences
const dateFormats = [
  "locale",
  "DD/MM/YYYY",
  "MM/DD/YYYY",
  "YYYY-MM-DD",
];

const paperSizes = ["A4", "58mm", "80mm"];

// Step 1 - Validate Business Configuration
export function validateBusinessConfiguration(
  data,
  options,
) {
  const errors = {};

  // Validate Country
  const validCountry = options.countries.some(
    (country) => country.code === data.countryCode,
  );

  if (!validCountry) {
    errors.countryCode = "Please select a valid country";
  }

  // Validate Currency
  const validCurrency = options.currencies.some(
    (currency) => currency.code === data.defaultCurrency,
  );

  if (!validCurrency) {
    errors.defaultCurrency = "Please select a valid currency";
  }

  // Validate Business Type
  const validBusiness = options.businessTypes.some(
    (business) => business.key === data.businessType,
  );

  if (!validBusiness) {
    errors.businessType = "Please select your business category";
  }

  // Validate Application Language
  const validAppLanguage = options.appLanguages.some(
    (language) => language.code === data.appLanguage,
  );

  if (!validAppLanguage) {
    errors.appLanguage = "Please select an application language";
  }

  // Validate Invoice Language
  const validInvoiceLanguage = options.languages.some(
    (language) => language.code === data.invoiceLanguage,
  );

  if (!validInvoiceLanguage) {
    errors.invoiceLanguage = "Please select an invoice language";
  }

  // Validate Date Format
  if (!dateFormats.includes(data.dateFormat)) {
    errors.dateFormat = "Please select a valid date format";
  }

  // Validate Paper Size
  if (!paperSizes.includes(data.invoicePaperSize)) {
    errors.invoicePaperSize = "Please select a valid paper size";
  }

  return {
    status: Object.keys(errors).length === 0,
    errors,
  };
}

// Step 2 - Validate Business Information
export function validateBusinessInformation(
  data,
  options,
) {
  const errors = {};

  const businessName = data.businessName.trim();
  const ownerName = data.ownerName.trim();
  const phone = data.phone.trim();
  const email = data.email.trim();
  const website = data.website.trim();

  // Validate Business Name
  if (!businessName) {
    errors.businessName = "Business name is required";
  } else if (businessName.length > 150) {
    errors.businessName =
      "Business name cannot exceed 150 characters";
  }

  // Validate Owner Name
  if (ownerName.length > 150) {
    errors.ownerName =
      "Owner name cannot exceed 150 characters";
  }

  // Validate Phone Country
  if (
    data.phoneCountryCode &&
    !options.countries.some(
      (country) => country.code === data.phoneCountryCode,
    )
  ) {
    errors.phoneCountryCode = "Please select a valid phone country";
  }

  // Validate Optional Phone Number
  if (phone) {
    if (
      !/^\+?[\d ()-]+$/.test(phone) ||
      !/\d/.test(phone) ||
      phone.length > 40
    ) {
      errors.phone = "Please enter a valid phone number";
    }

    if (!phone.startsWith("+") && !data.phoneCountryCode) {
      errors.phoneCountryCode = "Please select your phone country";
    }
  }

  // Validate Optional Email
  if (
    email &&
    (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    )
  ) {
    errors.email = "Please enter a valid email address";
  }

  // Validate Optional Website
  if (website) {
    try {
      const url = new URL(website);

      if (
        !["http:", "https:"].includes(url.protocol) ||
        !url.hostname ||
        url.username ||
        url.password ||
        website.length > 500
      ) {
        errors.website = "Please enter a valid website URL";
      }
    } catch {
      errors.website =
        "Enter a website URL starting with https:// or http://";
    }
  }

  // Validate Document Type
  if (
    !options.setupDocumentLabels?.includes(
      data.documentLabel,
    )
  ) {
    errors.documentLabel = "Please select a valid document type";
  }

  return {
    status: Object.keys(errors).length === 0,
    errors,
  };
}

// Validate Selected Business Logo
export function validateBusinessLogo(file) {
  if (!file) {
    return "";
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  const maxFileSize = 20 * 1024 * 1024;

  if (!allowedTypes.includes(file.type)) {
    return "Only JPG, PNG and WEBP images are allowed";
  }

  if (file.size === 0) {
    return "Please select a valid image";
  }

  if (file.size > maxFileSize) {
    return "Image size must not exceed 20 MB";
  }

  return "";
}