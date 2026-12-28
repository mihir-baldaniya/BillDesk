// Imports
const {
  selectableInvoiceTemplateKeys,
} = require("../constants/invoiceTemplates");

// Allowed Invoice Request Fields
// Allowed Invoice Fields
const invoiceFields = [
  "invoiceDate",
  "dueDate",
  "template",
  "documentLayout",
  "paperSize",
  "currency",
  "language",
  "taxMode",
  "taxPricing",
  "placeOfSupply",
  "clientInfo",
  "items",
  "additionalFields",
  "notes",
  "termsAndConditions",
];
// Custom Validation Error
class InvoiceInputError extends Error {
  constructor(message) {
    super(message);
    this.name = "InvoiceInputError";
  }
}

// Validate Object
function validateObject(value, message) {
  if (value === null) {
    throw new InvoiceInputError(message);
  }

  if (typeof value !== "object") {
    throw new InvoiceInputError(message);
  }

  if (Array.isArray(value)) {
    throw new InvoiceInputError(message);
  }
}

// Validate Invoice Request
function validateInvoiceBody(body) {
  validateObject(body, "Invalid invoice information");

  if (Object.keys(body).length === 0) {
    throw new InvoiceInputError("Provide invoice information");
  }

  for (const field of Object.keys(body)) {
    if (!invoiceFields.includes(field)) {
      throw new InvoiceInputError(`Invalid invoice field: ${field}`);
    }
  }
}

// Validate MongoDB ID
function validateId(id, field) {
  if (id == null) return null;
  if (id === "") return null;

  if (typeof id !== "string") {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  return id.toLowerCase();
}

// Get Required Invoice ID
function getInvoiceId(req) {
  const id = validateId(req.params.id, "invoice ID");

  if (id === null) {
    throw new InvoiceInputError("Invoice ID is required");
  }

  return id;
}

// Validate Text
function validateText(value, field, maxLength = 500) {
  const text = value ?? "";

  if (typeof text !== "string") {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  if (text.length > maxLength) {
    throw new InvoiceInputError(`${field} is too long`);
  }

  return text.trim();
}

// Validate Date
function validateDate(value, field) {
  if (typeof value !== "string") {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  if (date.toISOString().slice(0, 10) !== value) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  return date;
}

// Validate Phone Number
function validatePhone(value) {
  const phone = validateText(value, "client phone", 30);

  if (phone === "") return "";

  if (!/^\+?[\d\s()-]+$/.test(phone)) {
    throw new InvoiceInputError("Invalid client phone number");
  }

  const digits = phone.replace(/\D/g, "");

  if (!/^\d{7,15}$/.test(digits)) {
    throw new InvoiceInputError("Invalid client phone number");
  }

  return phone;
}

// Validate Email Address
function validateEmail(value) {
  const email = validateText(value, "client email", 254);

  if (email === "") return "";

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw new InvoiceInputError("Invalid client email");
  }

  return email;
}

// Validate Additional Business Fields
function validateAdditionalFields(fields, allowedFields) {
  if (fields == null) return {};

  validateObject(fields, "Invalid additional fields");

  const result = {};

  for (const [name, value] of Object.entries(fields)) {
    const exists = allowedFields.some(
      (field) => field.name === name,
    );

    if (!exists) {
      throw new InvoiceInputError(`Invalid business field: ${name}`);
    }

    if (["__proto__", "constructor", "prototype"].includes(name)) {
      throw new InvoiceInputError("Invalid business field");
    }

    result[name] = validateText(value, name);
  }

  return result;
}

// Validate Invoice Template
function validateTemplate(value, currentTemplate) {
  const template = validateText(value, "invoice template", 50);

  // Preserve Previously Saved Elegant Invoices
  if (template === "elegant") {
    if (currentTemplate === "elegant") {
      return template;
    }
  }

  if (!selectableInvoiceTemplateKeys.includes(template)) {
    throw new InvoiceInputError("Invalid invoice template");
  }

  return template;
}

// Protect Currency and Language Preferences
function validateLockedPreferences(body, invoice) {
  const fields = ["currency", "language"];

  for (const field of fields) {
    if (Object.hasOwn(body, field)) {
      if (body[field] !== invoice[field]) {
        throw new InvoiceInputError(`${field} cannot be changed`);
      }
    }
  }
}

// Validate Pagination Number
function validatePageNumber(value, field) {
  if (typeof value !== "string") {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  if (!/^\d+$/.test(value)) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number)) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  if (number < 1) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  return number;
}

// Export Validation Functions
module.exports = {
  InvoiceInputError,
  validateObject,
  validateInvoiceBody,
  validateId,
  getInvoiceId,
  validateText,
  validateDate,
  validatePhone,
  validateEmail,
  validateAdditionalFields,
  validateTemplate,
  validateLockedPreferences,
  validatePageNumber,
};