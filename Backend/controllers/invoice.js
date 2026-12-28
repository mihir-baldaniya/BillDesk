// Imports
const Invoice = require("../models/Invoice");
const Details = require("../models/Details");
const { generateInvoiceNumber } = require("../services/invoiceNumberService");
const { defaultInvoiceTemplate } = require("../constants/invoiceTemplates");

// Invoice Validation
const {
  validateObject,
  validateInvoiceBody,
  validateDate,
  validateText,
  validatePageNumber,
  getInvoiceId,
  InvoiceInputError,
} = require("../utils/invoiceValidation");

// Invoice Data Service
const {
  privateSelection,
  getBusinessType,
  getBusinessInfo,
  getPaymentInfo,
  applyInvoiceChanges,
  getInvoiceData,
  getInvoiceSummary,
} = require("../services/invoiceDataService");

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
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;

    // Validate Request
    validateInvoiceBody(req.body);

    const body = { ...req.body };
    const invoiceDate = validateDate(body.invoiceDate, "invoice date");

    // Find Business Profile
    const details = await Details.findOne({ userId }).select(
      "+phone +email +address +taxLabel +taxNumber " +
        "+upiId +bankName +accountNumber +ifscSwiftCode +signature",
    );

    if (!details) {
      return resp.status(404).json({
        status: false,
        message: "Please complete your business profile first",
      });
    }

    if (!details.invoiceSetupCompleted) {
      return resp.status(409).json({
        status: false,
        message: "Please complete invoice setup first",
      });
    }

    // Get Business Category
    const business = getBusinessType(details.businessType);

    // Get Document Label
    const documentLabel =
      details.documentLabel === "Custom"
        ? details.customLabel
        : details.documentLabel;

    // Get Default Invoice Template
    let template = details.invoiceTemplate ?? defaultInvoiceTemplate;

    // Support Old Elegant Preferences
    if (template === "elegant") {
      template = "plain";

      if (body.template === "elegant") {
        body.template = "plain";
      }
    }

    // Prepare Invoice Using Business Profile Settings
    const result = new Invoice({
      userId,
      businessType: details.businessType,
      invoiceDate,
      status: "draft",
      documentLabel,
      template,
      paperSize: details.invoicePaperSize ?? "A4",
      currency: details.defaultCurrency,
      language: details.invoiceLanguage,
      taxMode: details.defaultTaxMode,
      taxPricing: details.defaultTaxPricing,
      businessInfo: getBusinessInfo(details),
      paymentInfo: getPaymentInfo(details),
      signature: details.signature,
    });

    // Prepare Layout, Client, Items and Invoice Totals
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

    // Save Invoice
    result.set(invoiceIdentity);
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
  resp.set("Cache-Control", "no-store");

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
    const searchText = validateText(search, "search", 100);

    // Validate Invoice Status
    const statuses = ["all", "draft", "issued", "sent", "cancelled"];

    if (!statuses.includes(status)) {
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

    if (!Object.hasOwn(sortingOptions, sort)) {
      throw new InvoiceInputError("Invalid sorting option");
    }

    // Get Authenticated User Invoices Only
    const filter = { userId };

    if (status !== "all") {
      filter.status = status;
    }

    // Search Invoice Number or Client Name
    if (searchText !== "") {
      const escapedSearch = searchText.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );

      filter.$or = [
        { invoiceNumber: { $regex: escapedSearch, $options: "i" } },
        { "clientInfo.name": { $regex: escapedSearch, $options: "i" } },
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

    if (currentPage > totalPages) {
      return resp.status(200).json({
        status: true,
        message: "No invoices found",
        data: [],
        pagination,
      });
    }

    // Fetch Invoice Summary Information
    const result = await Invoice.find(filter)
      .select(
        "invoiceNumber invoiceDate dueDate status currency " +
          "template documentLayout paperSize businessType " +
          "createdAt updatedAt clientInfo.name " +
          "clientInfo.isWalkIn totals.totalAmount",
      )
      .sort(sortingOptions[sort])
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean();

    // Support Existing Invoices Without Document Layout
    for (const invoice of result) {
      if (!invoice.documentLayout) {
        invoice.documentLayout = ["58mm", "80mm"].includes(
          invoice.paperSize,
        )
          ? "long"
          : "a4";
      }
    }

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
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);

    // Find Invoice and Verify Ownership
    const result = await Invoice.findOne({
      _id: invoiceId,
      userId,
    })
      .select(privateSelection)
      .lean();

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    // Prepare Layout and Decrypt Invoice Information
    const data = getInvoiceData(result);

    return resp.status(200).json({
      status: true,
      message: "Invoice found successfully",
      data,
    });
  } catch (error) {
    return handleError(resp, error, "Failed to fetch invoice");
  }
}

// PUT - Update Invoice
async function handleInvoiceUpdate(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);

    validateInvoiceBody(req.body);

    // Find Invoice and Verify Ownership
    const result = await Invoice.findOne({
      _id: invoiceId,
      userId,
    });

    if (!result) {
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

    // Use Original Business Category
    const business = getBusinessType(result.businessType);

    // Validate and Update Invoice Information
    await applyInvoiceChanges(result, req.body, business, userId);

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
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);

    validateObject(req.body, "Invoice status is required");

    const { status, cancellationReason = "" } = req.body;
    const allowedStatuses = ["issued", "sent", "cancelled"];

    if (!allowedStatuses.includes(status)) {
      return resp.status(400).json({
        status: false,
        message: "Invalid invoice status",
      });
    }

    // Find Invoice and Verify Ownership
    const result = await Invoice.findOne({
      _id: invoiceId,
      userId,
    });

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    // Return Existing Status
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

    if (!statusChanges[result.status].includes(status)) {
      return resp.status(409).json({
        status: false,
        message: "Invoice status cannot be changed",
      });
    }

    // Validate Invoice Before Issuing or Sending
    if (["issued", "sent"].includes(status)) {
      if (result.items.length === 0) {
        return resp.status(400).json({
          status: false,
          message: "Add at least one invoice item",
        });
      }

      if (!result.clientInfo.isWalkIn) {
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

    // Save Updated Status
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
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);

    // Delete User-Owned Draft Invoice Only
    const result = await Invoice.findOneAndDelete({
      _id: invoiceId,
      userId,
      status: "draft",
    });

    if (!result) {
      const exists = await Invoice.exists({
        _id: invoiceId,
        userId,
      });

      if (!exists) {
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

// Export Invoice Controllers
module.exports = {
  handleInvoiceInsert,
  handleInvoiceGetAll,
  handleInvoiceGet,
  handleInvoiceUpdate,
  handleInvoiceStatusUpdate,
  handleInvoiceDelete,
};