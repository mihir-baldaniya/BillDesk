const Invoice = require("../models/Invoice");
const Details = require("../models/Details");
const { generateInvoiceNumber } = require("../services/invoiceNumberService");
const { defaultInvoiceTemplate } = require("../constants/invoiceTemplates");

const {
  validateObject,
  validateInvoiceBody,
  validateDate,
  validateText,
  validatePageNumber,
  getInvoiceId,
  InvoiceInputError,
} = require("../utils/invoiceValidation");

const {
  privateSelection,
  getBusinessType,
  getBusinessInfo,
  getPaymentInfo,
  applyInvoiceChanges,
  getInvoiceData,
  getInvoiceSummary,
} = require("../services/invoiceDataService");

const invoiceStatuses = ["all", "draft", "issued", "sent", "cancelled"];

const statusChanges = {
  draft: ["issued", "sent", "cancelled"],
  issued: ["sent", "cancelled"],
  sent: ["cancelled"],
  cancelled: [],
};

const sortingOptions = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  "invoice-newest": { invoiceDate: -1, _id: -1 },
  "invoice-oldest": { invoiceDate: 1, _id: 1 },
};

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

// Common Error Handling
function handleError(resp, error, message) {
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

  if (["ValidationError", "CastError"].includes(error.name)) {
    return resp.status(400).json({
      status: false,
      message: "Invalid invoice information",
    });
  }

  if (["VersionError", "DocumentNotFoundError"].includes(error.name)) {
    return resp.status(409).json({
      status: false,
      message: "Invoice changed. Please refresh and try again",
    });
  }

  if (error.code === 11000) {
    return resp.status(409).json({
      status: false,
      message: "Duplicate invoice. Please try again",
    });
  }

  console.error(message, error.name);

  return resp.status(500).json({
    status: false,
    message,
  });
}

// POST - Create Invoice
// POST - Create Invoice
async function handleInvoiceInsert(req, resp) {
  resp.set("Cache-Control", "no-store");
  try {
    const userId = req.user.id;
    validateObject(req.body, "Invalid invoice information");
    const { expectedCurrency, ...body } = req.body;
    validateInvoiceBody(body);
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
    // Validate Original Invoice Currency
    if (!details.defaultCurrency) {
      throw new InvoiceInputError("Business currency is not configured");
    }
    if (
      expectedCurrency !== undefined &&
      expectedCurrency !== details.defaultCurrency
    ) {
      return resp.status(409).json({
        status: false,
        message: "Business currency has changed. Please refresh the invoice and try again",
      });
    }
    const business = getBusinessType(details.businessType);
    const documentLabel =
      details.documentLabel === "Custom"
        ? details.customLabel
        : details.documentLabel;
    // Resolve Invoice Template
    let template = details.invoiceTemplate ?? defaultInvoiceTemplate;
    if (template === "elegant") {
      template = "plain";
      if (body.template === "elegant") {
        body.template = "plain";
      }
    }
    // Create Invoice Snapshot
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
    // Validate and Calculate Invoice
    await applyInvoiceChanges(result, body, business, userId);
    result.status = "draft";
    await result.validate({
      pathsToSkip: [
        "invoiceNumber",
        "invoicePrefix",
        "invoiceYear",
        "invoiceSequence",
      ],
    });
    // Generate Invoice Number
    const invoiceIdentity = await generateInvoiceNumber(
      invoiceDate.getUTCFullYear(),
      details.invoicePrefix,
    );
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

    const searchText = validateText(search, "search", 100);

    if (!invoiceStatuses.includes(status)) {
      throw new InvoiceInputError("Invalid invoice status");
    }

    if (typeof sort !== "string") {
      throw new InvoiceInputError("Invalid sorting option");
    }

    if (!Object.hasOwn(sortingOptions, sort)) {
      throw new InvoiceInputError("Invalid sorting option");
    }

    const currentPage = validatePageNumber(page, "page number");
    const pageLimit = validatePageNumber(limit, "page limit");

    if (pageLimit > 100) {
      throw new InvoiceInputError("Maximum page limit is 100");
    }

    const filter = { userId };

    if (status !== "all") {
      filter.status = status;
    }

    // Search by Invoice Number or Client Name
    if (searchText) {
      const escapedSearch = searchText.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );

      filter.$or = [
        {
          invoiceNumber: {
            $regex: escapedSearch,
            $options: "i",
          },
        },
        {
          "clientInfo.name": {
            $regex: escapedSearch,
            $options: "i",
          },
        },
      ];
    }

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
    const result = await Invoice.findOne({
      _id: getInvoiceId(req),
      userId: req.user.id,
    })
      .select(privateSelection)
      .lean();

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Invoice found successfully",
      data: getInvoiceData(result),
    });
  } catch (error) {
    return handleError(resp, error, "Failed to fetch invoice");
  }
}

// PUT - Update Draft Invoice
// PUT - Update Draft Invoice
async function handleInvoiceUpdate(req, resp) {
  resp.set("Cache-Control", "no-store");
  try {
    const userId = req.user.id;
    const invoiceId = getInvoiceId(req);
    validateObject(req.body, "Invalid invoice information");
    const { expectedCurrency, ...body } = req.body;
    validateInvoiceBody(body);
    // Find Existing Invoice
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
    if (result.status !== "draft") {
      return resp.status(409).json({
        status: false,
        message: "Only draft invoices can be edited",
      });
    }
    // Preserve Original Invoice Currency
    if (!result.currency) {
      throw new InvoiceInputError("Original invoice currency is not available");
    }
    if (
      expectedCurrency !== undefined &&
      expectedCurrency !== result.currency
    ) {
      return resp.status(409).json({
        status: false,
        message: "Invoice currency does not match. Please refresh and try again",
      });
    }
    const business = getBusinessType(result.businessType);
    // Validate and Update Invoice
    await applyInvoiceChanges(result, body, business, userId);
    result.status = "draft";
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
// Validate Invoice Before Issue
function validateInvoiceIssue(invoice) {
  if (invoice.items.length === 0) {
    throw new InvoiceInputError("Add at least one invoice item");
  }

  if (!invoice.clientInfo.isWalkIn) {
    if (!invoice.clientInfo.name.trim()) {
      throw new InvoiceInputError("Client name is required");
    }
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

    if (!["issued", "sent", "cancelled"].includes(status)) {
      throw new InvoiceInputError("Invalid invoice status");
    }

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

    if (result.status === status) {
      return resp.status(200).json({
        status: true,
        message: "Invoice status already updated",
        data: getInvoiceSummary(result),
      });
    }

    if (!statusChanges[result.status].includes(status)) {
      return resp.status(409).json({
        status: false,
        message: "Invoice status cannot be changed",
      });
    }

    const now = new Date();

    // Issue or Send Invoice
    if (["issued", "sent"].includes(status)) {
      validateInvoiceIssue(result);

      if (result.issuedAt == null) {
        result.issuedAt = now;
      }
    }

    if (status === "sent") {
      result.sentAt = now;
    }

    // Cancel Invoice
    if (status === "cancelled") {
      result.cancellationReason = validateText(
        cancellationReason,
        "cancellation reason",
      );

      result.cancelledAt = now;
    }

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

module.exports = {
  handleInvoiceInsert,
  handleInvoiceGetAll,
  handleInvoiceGet,
  handleInvoiceUpdate,
  handleInvoiceStatusUpdate,
  handleInvoiceDelete,
};