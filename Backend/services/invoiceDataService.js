// Imports
const Client = require("../models/Client");
const Item = require("../models/Item");
const cloudinary = require("../config/cloudinary");
const { businessTypes } = require("../constants/businessTypes");
const { encryptData, decryptData } = require("../utils/encryption");
const { calculateInvoice } = require("./invoiceCalculationService");
// Invoice Validation
const {
  InvoiceInputError,
  validateObject,
  validateId,
  validateText,
  validateDate,
  validatePhone,
  validateEmail,
  validateTemplate,
  validateAdditionalFields,
  validateLockedPreferences,
} = require("../utils/invoiceValidation");
// Private Invoice Fields
const privateSelection = [
  "+businessInfo.phone",
  "+businessInfo.email",
  "+businessInfo.address",
  "+businessInfo.taxLabel",
  "+businessInfo.taxNumber",
  "+clientInfo.phone",
  "+clientInfo.email",
  "+clientInfo.address",
  "+clientInfo.taxNumber",
  "+paymentInfo.upiId",
  "+paymentInfo.bankName",
  "+paymentInfo.accountNumber",
  "+paymentInfo.ifscSwiftCode",
  "+signature",
].join(" ");
// Get Business Category
function getBusinessType(key) {
  const business = businessTypes.find((item) => item.key === key);
  if (!business) {
    throw new InvoiceInputError("Invalid business category");
  }
  return business;
}
// Get Layout from Paper Size
function getLayoutFromPaperSize(paperSize) {
  return ["58mm", "80mm"].includes(paperSize) ? "long" : "a4";
}
// Get Saved Invoice Layout
function getDocumentLayout(invoice) {
  return invoice.documentLayout ??
    getLayoutFromPaperSize(invoice.paperSize);
}
// Generate Temporary Image URL
function getImageUrl(publicId) {
  if (!publicId) return "";
  return cloudinary.utils.private_download_url(
    publicId,
    "webp",
    {
      resource_type: "image",
      type: "authenticated",
      expires_at: Math.floor(Date.now() / 1000) + 300,
      attachment: false,
    },
  );
}
// Prepare Business Information
function getBusinessInfo(details) {
  return {
    businessName: details.businessName,
    businessLogo: details.businessLogo,
    phone: details.phone,
    email: details.email,
    address: details.address,
    city: details.city,
    state: details.state,
    country: details.country,
    taxLabel: details.taxLabel,
    taxNumber: details.taxNumber,
  };
}
// Prepare Payment Information
function getPaymentInfo(details) {
  return {
    upiId: details.upiId,
    bankName: details.bankName,
    accountNumber: details.accountNumber,
    ifscSwiftCode: details.ifscSwiftCode,
  };
}
// Prepare Client Information
async function getClientInfo(client, userId, business) {
  validateObject(client, "Invalid client information");
  const clientId = validateId(client.clientId, "client ID");
  const isWalkIn = client.isWalkIn ?? false;
  if (typeof isWalkIn !== "boolean") {
    throw new InvoiceInputError("Invalid customer type");
  }
  if (isWalkIn) {
    if (business.allowWalkIn !== true) {
      throw new InvoiceInputError(
        "Walk-in customers are not supported",
      );
    }
    if (clientId !== null) {
      throw new InvoiceInputError("Invalid walk-in customer");
    }
  }
  let name = validateText(client.name, "client name");
  // Verify Client Ownership
  if (clientId !== null) {
    const exists = await Client.exists({
      _id: clientId,
      userId,
    });
    if (!exists) {
      throw new InvoiceInputError("Client not found");
    }
    if (!name) {
      throw new InvoiceInputError("Client name is required");
    }
  }
  if (isWalkIn && !name) {
    name = "Walk-in Customer";
  }
  const phone = validatePhone(client.phone);
  const email = validateEmail(client.email);
  const address = validateText(client.address, "client address");
  const taxNumber = validateText(client.taxNumber, "tax number");
  return {
    clientId,
    name,
    phone: encryptData(phone),
    email: encryptData(email),
    address: encryptData(address),
    state: validateText(client.state, "client state"),
    taxNumber: encryptData(taxNumber),
    isWalkIn,
  };
}
// Validate Catalogue Items
async function validateCatalogueItems(itemIds, userId, currency) {
  if (itemIds.size === 0) return;
  if (typeof currency !== "string" || !currency) {
    throw new InvoiceInputError("Invalid invoice currency");
  }
  // Verify Item Ownership and Availability
  const items = await Item.find({
    _id: { $in: [...itemIds] },
    userId,
    isActive: true,
  })
    .select("name currency")
    .lean();
  if (items.length !== itemIds.size) {
    throw new InvoiceInputError(
      "One or more items are unavailable",
    );
  }
  // Validate Original Item Currency
  for (const item of items) {
    if (!item.currency) {
      throw new InvoiceInputError(
        `Please confirm the original currency of "${item.name}" before adding it to an invoice`,
      );
    }
    if (item.currency !== currency) {
      throw new InvoiceInputError(
        `"${item.name}" is priced in ${item.currency}. This invoice requires ${currency} prices`,
      );
    }
  }
}
// Prepare and Validate Invoice Items
async function prepareItems(items, userId, business, currency) {
  if (!Array.isArray(items)) {
    throw new InvoiceInputError("Invalid invoice items");
  }
  if (items.length > 500) {
    throw new InvoiceInputError("Too many invoice items");
  }
  const result = [];
  const itemIds = new Set();
  for (const item of items) {
    validateObject(item, "Invalid invoice item");
    const itemId = validateId(item.itemId, "item ID");
    const description = validateText(item.description, "description");
    const unit = validateText(item.unit, "unit", 30);
    if (!description) {
      throw new InvoiceInputError("Item description is required");
    }
    if (itemId !== null) {
      itemIds.add(String(itemId));
    }
    result.push({
      itemId,
      description,
      quantity: item.quantity ?? 1,
      rate: item.rate,
      unit: unit || business.defaultUnit,
      discountRate: item.discountRate ?? 0,
      taxRate: item.taxRate ?? 0,
      hsnSacCode: validateText(
        item.hsnSacCode,
        "HSN/SAC code",
        20,
      ),
      additionalFields: validateAdditionalFields(
        item.additionalFields,
        business.itemFields,
      ),
    });
  }
  // Validate Catalogue Item Currency
  await validateCatalogueItems(
    itemIds,
    userId,
    currency,
  );
  return result;
}
// Update Invoice Dates
function updateInvoiceDates(result, body) {
  if (Object.hasOwn(body, "invoiceDate")) {
    const date = validateDate(body.invoiceDate, "invoice date");
    if (
      result.invoiceYear != null &&
      date.getUTCFullYear() !== result.invoiceYear
    ) {
      throw new InvoiceInputError("Invoice year cannot be changed");
    }
    result.invoiceDate = date;
  }
  if (Object.hasOwn(body, "dueDate")) {
    result.dueDate = null;
    if (body.dueDate != null && body.dueDate !== "") {
      result.dueDate = validateDate(body.dueDate, "due date");
    }
  }
  if (
    result.dueDate != null &&
    result.dueDate < result.invoiceDate
  ) {
    throw new InvoiceInputError(
      "Due date cannot be before invoice date",
    );
  }
}
// Validate Invoice Layout and Paper Size
function validateDocumentLayout(layout, paperSize) {
  const layouts = ["full", "a4", "mobile", "long"];
  const paperSizes = ["A4", "58mm", "80mm"];
  if (!layouts.includes(layout)) {
    throw new InvoiceInputError("Invalid invoice layout");
  }
  if (!paperSizes.includes(paperSize)) {
    throw new InvoiceInputError("Invalid paper size");
  }
  if (layout === "long") {
    if (paperSize === "A4") {
      throw new InvoiceInputError(
        "Select 58mm or 80mm paper size",
      );
    }
  } else if (paperSize !== "A4") {
    throw new InvoiceInputError("Select A4 paper size");
  }
}
// Update Invoice Preferences
function updateInvoicePreferences(result, body) {
  validateLockedPreferences(body, result);
  if (Object.hasOwn(body, "template")) {
    result.template = validateTemplate(
      body.template,
      result.template,
    );
  }
  const previousPaperSize = result.paperSize;
  const fields = [
    "documentLayout",
    "paperSize",
    "taxMode",
    "taxPricing",
  ];
  for (const field of fields) {
    if (Object.hasOwn(body, field)) {
      const value = validateText(body[field], field);
      if (!value) {
        throw new InvoiceInputError(`Invalid ${field}`);
      }
      result[field] = value;
    }
  }
  if (!Object.hasOwn(body, "documentLayout")) {
    if (previousPaperSize !== result.paperSize) {
      result.documentLayout = getLayoutFromPaperSize(
        result.paperSize,
      );
    } else {
      result.documentLayout = getDocumentLayout(result);
    }
  }
  validateDocumentLayout(
    result.documentLayout,
    result.paperSize,
  );
}
// Update Invoice Text Fields
function updateInvoiceText(result, body) {
  const fields = {
    placeOfSupply: 500,
    notes: 3000,
    termsAndConditions: 3000,
  };
  for (const [field, maxLength] of Object.entries(fields)) {
    if (Object.hasOwn(body, field)) {
      result[field] = validateText(
        body[field],
        field,
        maxLength,
      );
    }
  }
}
// Update Items and Calculate Totals
async function updateInvoiceItems(result, body, business, userId) {
  const fields = ["items", "taxMode", "taxPricing"];
  const recalculate = fields.some((field) =>
    Object.hasOwn(body, field),
  );
  if (!recalculate) return;
  const hasNewItems = Object.hasOwn(body, "items");
  let items;
  // Validate Submitted Invoice Items
  if (hasNewItems) {
    items = await prepareItems(
      body.items,
      userId,
      business,
      result.currency,
    );
  } else {
    items = result.items.map((item) =>
      item.toObject({ flattenMaps: true }),
    );
  }
  // Calculate Original Invoice Amounts
  const calculation = calculateInvoice(
    items,
    result.taxMode,
    result.taxPricing,
  );
  calculation.items.forEach((item, index) => {
    item.itemId = items[index].itemId;
    item.unit = items[index].unit;
    if (!hasNewItems) {
      item._id = result.items[index]._id;
    }
  });
  result.items = calculation.items;
  result.totals = calculation.totals;
}
// Apply Invoice Changes
async function applyInvoiceChanges(result, body, business, userId) {
  updateInvoiceDates(result, body);
  updateInvoicePreferences(result, body);
  updateInvoiceText(result, body);
  if (Object.hasOwn(body, "clientInfo")) {
    result.clientInfo = await getClientInfo(
      body.clientInfo,
      userId,
      business,
    );
  }
  if (Object.hasOwn(body, "additionalFields")) {
    result.additionalFields = validateAdditionalFields(
      body.additionalFields,
      business.invoiceFields,
    );
  }
  await updateInvoiceItems(result, body, business, userId);
}
// Decrypt Private Fields
function decryptFields(data, fields) {
  for (const field of fields) {
    data[field] = decryptData(data[field]);
  }
}
// Prepare Complete Invoice Response
function getInvoiceData(result) {
  result.documentLayout = getDocumentLayout(result);
  result.clientInfo = result.clientInfo ?? {};
  result.paymentInfo = result.paymentInfo ?? {};
  decryptFields(result.businessInfo, [
    "phone",
    "email",
    "address",
    "taxLabel",
    "taxNumber",
  ]);
  decryptFields(result.clientInfo, [
    "phone",
    "email",
    "address",
    "taxNumber",
  ]);
  decryptFields(result.paymentInfo, [
    "upiId",
    "bankName",
    "accountNumber",
    "ifscSwiftCode",
  ]);
  result.businessInfo.businessLogo = getImageUrl(
    result.businessInfo.businessLogo,
  );
  result.signature = getImageUrl(result.signature);
  delete result.userId;
  delete result.__v;
  return result;
}
// Prepare Invoice Summary
function getInvoiceSummary(result) {
  return {
    _id: result._id,
    invoiceNumber: result.invoiceNumber,
    invoiceDate: result.invoiceDate,
    dueDate: result.dueDate,
    status: result.status,
    currency: result.currency,
    template: result.template,
    documentLayout: getDocumentLayout(result),
    paperSize: result.paperSize,
    totals: result.totals,
  };
}
// Export Invoice Services
module.exports = {
  privateSelection,
  getBusinessType,
  getBusinessInfo,
  getPaymentInfo,
  applyInvoiceChanges,
  getInvoiceData,
  getInvoiceSummary,
};