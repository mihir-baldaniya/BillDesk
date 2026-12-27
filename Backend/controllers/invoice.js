// Imports
const Invoice = require("../models/Invoice");
const Details = require("../models/Details");
const Client = require("../models/Client");
const Item = require("../models/Item");
const cloudinary = require("../config/cloudinary");

const { businessTypes } = require("../constants/businessTypes");
const { encryptData, decryptData } = require("../utils/encryption");
const { generateInvoiceNumber } = require("../services/invoiceNumberService");
const { calculateInvoice } = require("../services/invoiceCalculationService");

// Allowed Invoice Update Fields
const invoiceFields = [
  "invoiceDate",
  "dueDate",
  "template",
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

// Private Invoice Fields
const privateSelection =
  "+businessInfo.phone +businessInfo.email " +
  "+businessInfo.address +businessInfo.taxLabel " +
  "+businessInfo.taxNumber +clientInfo.phone " +
  "+clientInfo.email +clientInfo.address +clientInfo.taxNumber " +
  "+paymentInfo.upiId +paymentInfo.bankName " +
  "+paymentInfo.accountNumber +paymentInfo.ifscSwiftCode +signature";

// Input Error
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
    if (invoiceFields.includes(field) === false) {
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
  if (/^[a-fA-F0-9]{24}$/.test(id) === false) {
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
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) === false) {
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

// Validate Additional Business Fields
function validateAdditionalFields(fields, allowedFields) {
  if (fields == null) return {};
  validateObject(fields, "Invalid additional fields");
  const result = {};
  for (const [name, value] of Object.entries(fields)) {
    const exists = allowedFields.some((field) => field.name === name);
    if (exists === false) {
      throw new InvoiceInputError(`Invalid business field: ${name}`);
    }
    result[name] = validateText(value, name);
  }
  return result;
}

// Get Business Configuration
function getBusinessType(key) {
  const business = businessTypes.find((item) => item.key === key);
  if (business === undefined) {
    throw new InvoiceInputError("Invalid business category");
  }
  return business;
}

// Generate Temporary Image URL
function getImageUrl(publicId) {
  if (publicId == null) return "";
  if (publicId === "") return "";

  return cloudinary.utils.private_download_url(publicId, "webp", {
    resource_type: "image",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 300,
    attachment: false,
  });
}

// Business Information Snapshot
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

// Payment Information Snapshot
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

  // Validate Customer Type
  const clientId = validateId(client.clientId, "client ID");
  const isWalkIn = client.isWalkIn ?? false;

  if (typeof isWalkIn !== "boolean") {
    throw new InvoiceInputError("Invalid customer type");
  }

  if (isWalkIn) {
    if (business.allowWalkIn === false) {
      throw new InvoiceInputError("Walk-in customers are not supported");
    }
    if (clientId !== null) {
      throw new InvoiceInputError("Invalid walk-in customer");
    }
  }

  // Validate Customer Fields
  let name = validateText(client.name, "client name");
  const phone = validateText(client.phone, "client phone");
  const email = validateText(client.email, "client email");

  // Verify Saved Client Ownership
  if (clientId !== null) {
    const exists = await Client.exists({ _id: clientId, userId });
    if (exists === null) {
      throw new InvoiceInputError("Client not found");
    }
    if (name === "") {
      throw new InvoiceInputError("Client name is required");
    }
  }

  // Validate Phone Number
  if (phone !== "") {
    if (/^\+?[\d\s()-]+$/.test(phone) === false) {
      throw new InvoiceInputError("Invalid client phone number");
    }
    const digits = phone.replace(/\D/g, "");
    if (/^\d{7,15}$/.test(digits) === false) {
      throw new InvoiceInputError("Invalid client phone number");
    }
  }

  // Validate Email
  if (email !== "") {
    if (/^\S+@\S+\.\S+$/.test(email) === false) {
      throw new InvoiceInputError("Invalid client email");
    }
  }

  // Set Walk-In Customer Name
  if (isWalkIn) {
    if (name === "") name = "Walk-in Customer";
  }

  // Encrypt Private Customer Information
  return {
    clientId,
    name,
    phone: encryptData(phone),
    email: encryptData(email),
    address: encryptData(validateText(client.address, "client address")),
    state: validateText(client.state, "client state"),
    taxNumber: encryptData(validateText(client.taxNumber, "tax number")),
    isWalkIn,
  };
}

// Prepare Invoice Items
async function prepareItems(items, userId, business) {
  if (Array.isArray(items) === false) {
    throw new InvoiceInputError("Invalid invoice items");
  }
  if (items.length > 500) {
    throw new InvoiceInputError("Too many invoice items");
  }

  const result = [];
  const itemIds = [];

  // Validate Each Item
  for (const item of items) {
    validateObject(item, "Invalid invoice item");

    const itemId = validateId(item.itemId, "item ID");
    const description = validateText(item.description, "description");
    let unit = validateText(item.unit, "unit", 30);

    if (description === "") {
      throw new InvoiceInputError("Item description is required");
    }

    if (unit === "") unit = business.defaultUnit;

    if (itemId !== null) {
      if (itemIds.includes(itemId) === false) {
        itemIds.push(itemId);
      }
    }

    result.push({
      itemId,
      description,
      quantity: item.quantity ?? 1,
      rate: item.rate,
      unit,
      discountRate: item.discountRate ?? 0,
      taxRate: item.taxRate ?? 0,
      hsnSacCode: validateText(item.hsnSacCode, "HSN/SAC code", 20),
      additionalFields: validateAdditionalFields(
        item.additionalFields,
        business.itemFields,
      ),
    });
  }

  // Verify Catalogue Item Ownership
  if (itemIds.length > 0) {
    const count = await Item.countDocuments({
      _id: { $in: itemIds },
      userId,
      isActive: true,
    });

    if (count !== itemIds.length) {
      throw new InvoiceInputError("One or more items are unavailable");
    }
  }

  return result;
}

// Apply Invoice Changes
// Reused by the create and update APIs.
async function applyInvoiceChanges(result, body, business, userId) {
  // Update Invoice Date
  if (Object.hasOwn(body, "invoiceDate")) {
    const date = validateDate(body.invoiceDate, "invoice date");

    if (result.invoiceYear != null) {
      if (date.getUTCFullYear() !== result.invoiceYear) {
        throw new InvoiceInputError("Invoice year cannot be changed");
      }
    }

    result.invoiceDate = date;
  }

  // Update Due Date
  if (Object.hasOwn(body, "dueDate")) {
    result.dueDate = null;

    if (body.dueDate != null) {
      if (body.dueDate !== "") {
        result.dueDate = validateDate(body.dueDate, "due date");
      }
    }
  }

  if (result.dueDate != null) {
    if (result.dueDate < result.invoiceDate) {
      throw new InvoiceInputError("Due date cannot be before invoice date");
    }
  }

  // Update Invoice Preferences
  const preferenceFields = [
    "template",
    "paperSize",
    "currency",
    "language",
    "taxMode",
    "taxPricing",
  ];

  for (const field of preferenceFields) {
    if (Object.hasOwn(body, field)) {
      const value = validateText(body[field], field);
      if (value === "") {
        throw new InvoiceInputError(`Invalid ${field}`);
      }
      result[field] = value;
    }
  }

  // Update Customer Information
  if (Object.hasOwn(body, "clientInfo")) {
    result.clientInfo = await getClientInfo(
      body.clientInfo,
      userId,
      business,
    );
  }

  // Update Business-Specific Fields
  if (Object.hasOwn(body, "additionalFields")) {
    result.additionalFields = validateAdditionalFields(
      body.additionalFields,
      business.invoiceFields,
    );
  }

  // Update Invoice Text Fields
  if (Object.hasOwn(body, "placeOfSupply")) {
    result.placeOfSupply = validateText(
      body.placeOfSupply,
      "place of supply",
    );
  }

  if (Object.hasOwn(body, "notes")) {
    result.notes = validateText(body.notes, "notes", 3000);
  }

  if (Object.hasOwn(body, "termsAndConditions")) {
    result.termsAndConditions = validateText(
      body.termsAndConditions,
      "terms and conditions",
      3000,
    );
  }

  // Check Whether Recalculation Is Required
  const calculationFields = ["items", "taxMode", "taxPricing"];

  const recalculate = calculationFields.some(
    (field) => Object.hasOwn(body, field),
  );

  if (recalculate) {
    let items = result.items;

    if (Object.hasOwn(body, "items")) {
      items = await prepareItems(body.items, userId, business);
    } else {
      items = result.items.map((item) =>
        item.toObject({ flattenMaps: true }),
      );
    }

    // Calculate Updated Invoice Totals
    const calculation = calculateInvoice(
      items,
      result.taxMode,
      result.taxPricing,
    );

    // Preserve Item IDs When Only Tax Settings Change
    if (Object.hasOwn(body, "items") === false) {
      calculation.items.forEach((item, index) => {
        item._id = result.items[index]._id;
      });
    }

    result.items = calculation.items;
    result.totals = calculation.totals;
  }
}

// Return Invoice Summary
function getInvoiceSummary(result) {
  return {
    _id: result._id,
    invoiceNumber: result.invoiceNumber,
    invoiceDate: result.invoiceDate,
    dueDate: result.dueDate,
    status: result.status,
    currency: result.currency,
    template: result.template,
    totals: result.totals,
  };
}

// Validate Pagination Number
function validatePageNumber(value, field) {
  if (typeof value !== "string") {
    throw new InvoiceInputError(`Invalid ${field}`);
  }
  if (/^\d+$/.test(value) === false) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  const number = Number(value);

  if (Number.isSafeInteger(number) === false) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }
  if (number < 1) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  return number;
}

// Common Error Handling
function handleError(resp, error, message) {
  const calculationErrors = [
    "Invalid item rate",
    "Invalid discount rate",
    "Invalid tax rate",
    "Invalid item quantity",
    "Invalid monetary amount",
    "Invalid invoice items",
    "Invalid tax mode",
    "Invalid tax pricing",
    "Invalid invoice total",
  ];

  if (error.name === "InvoiceInputError") {
    return resp.status(400).json({
      status: false,
      message: error.message,
    });
  }

  if (calculationErrors.includes(error.message)) {
    return resp.status(400).json({
      status: false,
      message: error.message,
    });
  }

  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid invoice information",
    });
  }

  if (error.name === "VersionError") {
    return resp.status(409).json({
      status: false,
      message: "Invoice changed. Please refresh and try again",
    });
  }

  if (error.name === "DocumentNotFoundError") {
    return resp.status(409).json({
      status: false,
      message: "Invoice is no longer available",
    });
  }

  if (error.code === 11000) {
    return resp.status(409).json({
      status: false,
      message: "Invoice number conflict. Please try again",
    });
  }

  console.error("Invoice Error:", error.name);

  return resp.status(500).json({
    status: false,
    message,
  });
}

// POST - Create Invoice
async function handleInvoiceInsert(req, resp) {
  try {
    const userId = req.user.id;
    const body = req.body;

    // Validate Request
    validateInvoiceBody(body);
    const invoiceDate = validateDate(body.invoiceDate, "invoice date");

    // Find Business Profile
    const details = await Details.findOne({ userId }).select(
      "+phone +email +address +taxLabel +taxNumber " +
        "+upiId +bankName +accountNumber +ifscSwiftCode +signature",
    );

    if (details === null) {
      return resp.status(404).json({
        status: false,
        message: "Please complete your business profile first",
      });
    }

    // Check Invoice Setup
    if (details.invoiceSetupCompleted !== true) {
      return resp.status(409).json({
        status: false,
        message: "Please complete invoice setup first",
      });
    }

    const business = getBusinessType(details.businessType);

    // Get Document Label
    let documentLabel = details.documentLabel;
    if (documentLabel === "Custom") {
      documentLabel = details.customLabel;
    }

    // Prepare Invoice Document
    const result = new Invoice({
      userId,
      businessType: details.businessType,
      invoiceDate,
      status: "draft",
      documentLabel,
      template: details.invoiceTemplate,
      paperSize: details.invoicePaperSize,
      currency: details.defaultCurrency,
      language: details.invoiceLanguage,
      taxMode: details.defaultTaxMode,
      taxPricing: details.defaultTaxPricing,
      businessInfo: getBusinessInfo(details),
      paymentInfo: getPaymentInfo(details),
      signature: details.signature,
    });

    // Apply Invoice Information and Calculate Totals
    await applyInvoiceChanges(result, body, business, userId);

    // Validate Before Generating Invoice Number
    await result.validate({
      pathsToSkip: [
        "invoiceNumber",
        "invoicePrefix",
        "invoiceYear",
        "invoiceSequence",
      ],
    });

    // Generate Unique Invoice Number
    const invoiceIdentity = await generateInvoiceNumber(
      invoiceDate.getUTCFullYear(),
      details.invoicePrefix,
    );

    result.set(invoiceIdentity);

    // Save Invoice
    await result.save();

    return resp.status(201).json({
      status: true,
      message: "Invoice created successfully",
      data: getInvoiceSummary(result),
    });
  } catch (error) {
    return handleError(resp, error, "Failed to create invoice");
  }
}

// GET - All Invoices
async function handleInvoiceGetAll(req, resp) {
  try {
    const userId = req.user.id;
    const {
      search = "",
      status = "all",
      sort = "newest",
      page = "1",
      limit = "10",
    } = req.query;

    // Validate Search
    if (typeof search !== "string") {
      throw new InvoiceInputError("Invalid search value");
    }
    if (search.length > 100) {
      throw new InvoiceInputError("Search value is too long");
    }

    // Validate Status
    const allowedStatuses = [
      "all",
      "draft",
      "issued",
      "sent",
      "cancelled",
    ];

    if (allowedStatuses.includes(status) === false) {
      throw new InvoiceInputError("Invalid invoice status");
    }

    // Validate Pagination
    const currentPage = validatePageNumber(page, "page number");
    const pageLimit = validatePageNumber(limit, "page limit");

    if (pageLimit > 100) {
      throw new InvoiceInputError("Maximum page limit is 100");
    }

    // Sorting Options
    const sortingOptions = {
      newest: { createdAt: -1, _id: -1 },
      oldest: { createdAt: 1, _id: 1 },
      "invoice-newest": { invoiceDate: -1, _id: -1 },
      "invoice-oldest": { invoiceDate: 1, _id: 1 },
    };

    if (typeof sort !== "string") {
      throw new InvoiceInputError("Invalid sorting option");
    }
    if (Object.hasOwn(sortingOptions, sort) === false) {
      throw new InvoiceInputError("Invalid sorting option");
    }

    // Apply User and Status Filters
    const filter = { userId };

    if (status !== "all") {
      filter.status = status;
    }

    // Search Invoice Number or Client Name
    if (search.trim() !== "") {
      const searchText = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { invoiceNumber: { $regex: searchText, $options: "i" } },
        { "clientInfo.name": { $regex: searchText, $options: "i" } },
      ];
    }

    // Calculate Pagination
    const totalInvoices = await Invoice.countDocuments(filter);
    const totalPages = Math.ceil(totalInvoices / pageLimit);

    const pagination = {
      totalInvoices,
      totalPages,
      currentPage,
      limit: pageLimit,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1 ? totalPages > 0 : false,
    };

    resp.set("Cache-Control", "no-store");

    // Check Empty Invoice List
    if (currentPage > totalPages) {
      return resp.status(200).json({
        status: true,
        message: "No invoices found",
        data: [],
        pagination,
      });
    }

    // Fetch Invoice List
    const result = await Invoice.find(filter)
      .select(
        "invoiceNumber invoiceDate dueDate status currency " +
          "template paperSize businessType createdAt updatedAt " +
          "clientInfo.name clientInfo.isWalkIn totals.totalAmount",
      )
      .sort(sortingOptions[sort])
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean();

    return resp.status(200).json({
      status: true,
      message: "Invoices found successfully",
      data: result,
      pagination,
    });
  } catch (error) {
    return handleError(resp, error, "Failed to fetch invoices");
  }
}

// GET - Single Invoice
async function handleInvoiceGet(req, resp) {
  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);

    // Find Invoice with Private Fields
    const result = await Invoice.findOne({
      _id: invoiceId,
      userId,
    })
      .select(privateSelection)
      .lean();

    if (result === null) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    // Decrypt Business Information
    const business = result.businessInfo;
    business.phone = decryptData(business.phone);
    business.email = decryptData(business.email);
    business.address = decryptData(business.address);
    business.taxLabel = decryptData(business.taxLabel);
    business.taxNumber = decryptData(business.taxNumber);
    business.businessLogo = getImageUrl(business.businessLogo);

    // Decrypt Customer Information
    const client = result.clientInfo;
    client.phone = decryptData(client.phone);
    client.email = decryptData(client.email);
    client.address = decryptData(client.address);
    client.taxNumber = decryptData(client.taxNumber);

    // Decrypt Payment Information
    const payment = result.paymentInfo;
    payment.upiId = decryptData(payment.upiId);
    payment.bankName = decryptData(payment.bankName);
    payment.accountNumber = decryptData(payment.accountNumber);
    payment.ifscSwiftCode = decryptData(payment.ifscSwiftCode);

    // Generate Signature URL
    result.signature = getImageUrl(result.signature);

    // Remove Internal Fields
    delete result.userId;
    delete result.__v;

    resp.set("Cache-Control", "no-store");

    return resp.status(200).json({
      status: true,
      message: "Invoice found successfully",
      data: result,
    });
  } catch (error) {
    return handleError(resp, error, "Failed to fetch invoice");
  }
}

// PUT - Update Invoice
async function handleInvoiceUpdate(req, resp) {
  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);
    const body = req.body;

    // Validate Update Information
    validateInvoiceBody(body);

    // Find Invoice
    const result = await Invoice.findOne({
      _id: invoiceId,
      userId,
    });

    if (result === null) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    // Allow Editing Draft Invoices Only
    if (result.status !== "draft") {
      return resp.status(409).json({
        status: false,
        message: "Only draft invoices can be edited",
      });
    }

    // Use Original Invoice Business Configuration
    const business = getBusinessType(result.businessType);

    // Update Invoice and Recalculate Totals
    await applyInvoiceChanges(result, body, business, userId);

    // Save Updated Invoice
    await result.save();

    return resp.status(200).json({
      status: true,
      message: "Invoice updated successfully",
      data: getInvoiceSummary(result),
    });
  } catch (error) {
    return handleError(resp, error, "Failed to update invoice");
  }
}

// PATCH - Update Invoice Status
async function handleInvoiceStatusUpdate(req, resp) {
  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);

    // Validate Request Body
    validateObject(req.body, "Invoice status is required");

    const { status, cancellationReason = "" } = req.body;

    // Validate Status
    const allowedStatuses = ["issued", "sent", "cancelled"];

    if (allowedStatuses.includes(status) === false) {
      return resp.status(400).json({
        status: false,
        message: "Invalid invoice status",
      });
    }

    // Find Invoice
    const result = await Invoice.findOne({
      _id: invoiceId,
      userId,
    });

    if (result === null) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    // Return Existing Status If Already Updated
    if (result.status === status) {
      return resp.status(200).json({
        status: true,
        message: "Invoice status already updated",
        data: getInvoiceSummary(result),
      });
    }

    // Allowed Invoice Status Changes
    const statusChanges = {
      draft: ["issued", "sent", "cancelled"],
      issued: ["sent", "cancelled"],
      sent: ["cancelled"],
      cancelled: [],
    };

    if (statusChanges[result.status].includes(status) === false) {
      return resp.status(409).json({
        status: false,
        message: "Invoice status cannot be changed",
      });
    }

    // Validate Invoice Before Finalizing
    if (["issued", "sent"].includes(status)) {
      if (result.items.length === 0) {
        return resp.status(400).json({
          status: false,
          message: "Add at least one invoice item",
        });
      }

      if (result.clientInfo.isWalkIn === false) {
        if (result.clientInfo.name.trim() === "") {
          return resp.status(400).json({
            status: false,
            message: "Client name is required",
          });
        }
      }

      if (result.issuedAt == null) {
        result.issuedAt = new Date();
      }
    }

    // Record Sent Date
    if (status === "sent") {
      result.sentAt = new Date();
    }

    // Record Cancellation Information
    if (status === "cancelled") {
      result.cancelledAt = new Date();
      result.cancellationReason = validateText(
        cancellationReason,
        "cancellation reason",
      );
    }

    // Update Invoice Status
    result.status = status;

    await result.save();

    return resp.status(200).json({
      status: true,
      message: `Invoice ${status} successfully`,
      data: getInvoiceSummary(result),
    });
  } catch (error) {
    return handleError(resp, error, "Failed to update invoice status");
  }
}

// DELETE - Draft Invoice
async function handleInvoiceDelete(req, resp) {
  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);

    // Delete Only Draft Invoices
    const result = await Invoice.findOneAndDelete({
      _id: invoiceId,
      userId,
      status: "draft",
    });

    if (result === null) {
      // Check Whether Invoice Exists
      const exists = await Invoice.exists({
        _id: invoiceId,
        userId,
      });

      if (exists === null) {
        return resp.status(404).json({
          status: false,
          message: "Invoice not found",
        });
      }

      return resp.status(409).json({
        status: false,
        message: "Only draft invoices can be deleted",
      });
    }

    // Invoice Counter Remains Unchanged
    return resp.status(200).json({
      status: true,
      message: "Invoice deleted successfully",
      data: {
        invoiceNumber: result.invoiceNumber,
      },
    });
  } catch (error) {
    return handleError(resp, error, "Failed to delete invoice");
  }
}

// Export Controllers
module.exports = {
  handleInvoiceInsert,
  handleInvoiceGetAll,
  handleInvoiceGet,
  handleInvoiceUpdate,
  handleInvoiceStatusUpdate,
  handleInvoiceDelete,
};