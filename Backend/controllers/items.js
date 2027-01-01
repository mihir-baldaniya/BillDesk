// Imports
const Item = require("../models/Item");
const Details = require("../models/Details");
const cloudinary = require("../config/cloudinary");
const { randomUUID } = require("crypto");
// Item Configuration
const {
  units,
  pageLimits,
  DEFAULT_UNIT,
  DEFAULT_TAX_RATE,
  DEFAULT_PAGE_LIMIT,
  MAX_IMAGE_SIZE,
} = require("../constants/itemOptions");
// Currency Configuration
const { currencies } = require("../constants/invoiceOptions");
const currencyCodes = currencies.map((currency) => currency.code);
const itemTypes = ["product", "service"];
// Item Validation Error
class ItemInputError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ItemInputError";
    this.status = status;
  }
}
// Validate Currency
function validateCurrency(value) {
  if (typeof value !== "string") {
    throw new ItemInputError(400, "Invalid item currency");
  }
  const currency = value.trim().toUpperCase();
  if (!currencyCodes.includes(currency)) {
    throw new ItemInputError(400, "Unsupported item currency");
  }
  return currency;
}
// Get Business Default Currency
async function getBusinessCurrency(userId) {
  const details = await Details.findOne({ userId })
    .select("defaultCurrency")
    .lean();
  if (
    !details ||
    !currencyCodes.includes(details.defaultCurrency)
  ) {
    throw new ItemInputError(
      409,
      "Please configure your business currency first",
    );
  }
  return details.defaultCurrency;
}
// Prepare Item Creation Currency
async function getCreateCurrency(userId, body) {
  const currency = await getBusinessCurrency(userId);
  if (
    body.currency !== undefined &&
    validateCurrency(body.currency) !== currency
  ) {
    throw new ItemInputError(
      409,
      "Business currency has changed. Please refresh and try again",
    );
  }
  return currency;
}
// Preserve Existing Item Currency
function getUpdateCurrency(item, body) {
  if (item.currency) {
    const currency = validateCurrency(item.currency);
    if (
      body.currency !== undefined &&
      validateCurrency(body.currency) !== currency
    ) {
      throw new ItemInputError(
        400,
        "Existing item currency cannot be changed directly",
      );
    }
    return currency;
  }
  // Review Currency for Legacy Items
  if (
    ![true, "true"].includes(body.confirmCurrency) ||
    !body.currency
  ) {
    throw new ItemInputError(
      409,
      "Please review and confirm the original item currency",
    );
  }
  return validateCurrency(body.currency);
}
// Prepare Item Data
function getItemFields(body, item = {}) {
  return {
    name: body.name,
    description: body.description || "",
    itemType: body.itemType ?? item.itemType ?? "product",
    rate: String(body.rate ?? "").trim() || undefined,
    unit: body.unit || item.unit || DEFAULT_UNIT,
    taxRate:
      body.taxRate === ""
        ? DEFAULT_TAX_RATE
        : body.taxRate ?? DEFAULT_TAX_RATE,
    hsnSacCode: body.hsnSacCode || "",
  };
}
// Upload Image
function uploadImage(file, publicId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        type: "authenticated",
        public_id: publicId,
        format: "webp",
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.public_id);
      },
    );
    stream.end(file.buffer);
  });
}
// Remove Unused Image
async function removeImage(publicId) {
  if (!publicId) return;
  try {
    const exists = await Item.exists({
      imagePublicId: publicId,
    });
    if (!exists) {
      await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        type: "authenticated",
        invalidate: true,
      });
    }
  } catch (error) {
    console.error("Unable to remove item image", error.name);
  }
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
// Return Item Data
function getItemData(item) {
  return {
    _id: item._id,
    name: item.name,
    description: item.description,
    itemType: item.itemType,
    rate: item.rate,
    currency: item.currency || null,
    requiresCurrencyReview: !item.currency,
    unit: item.unit,
    taxRate: item.taxRate,
    hsnSacCode: item.hsnSacCode,
    imageUrl: getImageUrl(item.imagePublicId),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}
// Common Error Handling
function handleError(error, resp, message) {
  if (error.name === "ItemInputError") {
    return resp.status(error.status).json({
      status: false,
      message: error.message,
    });
  }
  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid item information",
    });
  }
  if (error.name === "CastError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid item information or ID",
    });
  }
  if (
    ["VersionError", "DocumentNotFoundError"].includes(error.name)
  ) {
    return resp.status(409).json({
      status: false,
      message: "Item information changed. Please try again",
    });
  }
  if (error.code === 11000) {
    return resp.status(409).json({
      status: false,
      message: "Duplicate item information",
    });
  }
  console.error(message, {
    name: error.name,
    code: error.code,
  });
  return resp.status(500).json({
    status: false,
    message,
  });
}
// POST - Add New Item
async function handleItemInsert(req, resp) {
  let publicId = "";
  try {
    const userId = req.user.id;
    const body = req.body ?? {};
    // Set Original Item Currency
    const currency = await getCreateCurrency(userId, body);
    const result = new Item({
      ...getItemFields(body),
      userId,
      currency,
    });
    await result.validate();
    // Upload Item Image
    if (req.file) {
      publicId = `billdesk/items/${userId}/${randomUUID()}`;
      result.imagePublicId = await uploadImage(
        req.file,
        publicId,
      );
    }
    await result.save();
    return resp.status(201).json({
      status: true,
      message: "Item created successfully",
      data: getItemData(result),
    });
  } catch (error) {
    await removeImage(publicId);
    return handleError(error, resp, "Unable to create item");
  }
}
// GET - All Items with Search and Pagination
async function handleItemGetAll(req, resp) {
  try {
    let page = Number(req.query.page) || 1;
    let limit = Number(req.query.limit);
    if (!Number.isSafeInteger(page) || page < 1) {
      page = 1;
    }
    if (!pageLimits.includes(limit)) {
      limit = DEFAULT_PAGE_LIMIT;
    }
    const search = String(req.query.search || "")
      .trim()
      .slice(0, 100);
    const filter = {
      userId: req.user.id,
      isActive: true,
    };
    // Search by Name or Original Price
    if (search) {
      const searchText = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );
      filter.$or = [
        {
          name: {
            $regex: searchText,
            $options: "i",
          },
        },
      ];
      const price = Number(search);
      if (Number.isFinite(price)) {
        filter.$or.push({ rate: price });
      }
    }
    // Pagination
    const totalItems = await Item.countDocuments(filter);
    const totalPages = Math.max(
      1,
      Math.ceil(totalItems / limit),
    );
    page = Math.min(page, totalPages);
    const result = await Item.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    resp.set("Cache-Control", "no-store");
    return resp.status(200).json({
      status: true,
      message: "Items found successfully",
      data: result.map(getItemData),
      pagination: {
        currentPage: page,
        limit,
        totalItems,
        totalPages,
      },
    });
  } catch (error) {
    return handleError(error, resp, "Unable to fetch items");
  }
}
// GET - Single Item
async function handleItemGetSingle(req, resp) {
  try {
    const result = await Item.findOne({
      _id: req.params.id,
      userId: req.user.id,
      isActive: true,
    });
    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Item not found",
      });
    }
    resp.set("Cache-Control", "no-store");
    return resp.status(200).json({
      status: true,
      message: "Item found successfully",
      data: getItemData(result),
    });
  } catch (error) {
    return handleError(error, resp, "Unable to fetch item");
  }
}
// PUT - Update Item
async function handleItemUpdate(req, resp) {
  let publicId = "";
  try {
    const userId = req.user.id;
    const body = req.body ?? {};
    const result = await Item.findOne({
      _id: req.params.id,
      userId,
      isActive: true,
    });
    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Item not found",
      });
    }
    // Preserve Original Currency
    const currency = getUpdateCurrency(result, body);
    const oldImage = result.imagePublicId;
    result.set({
      ...getItemFields(body, result),
      currency,
    });
    await result.validate();
    // Replace Item Image
    if (req.file) {
      publicId = `billdesk/items/${userId}/${randomUUID()}`;
      result.imagePublicId = await uploadImage(
        req.file,
        publicId,
      );
    }
    await result.save();
    if (req.file) {
      await removeImage(oldImage);
    }
    return resp.status(200).json({
      status: true,
      message: "Item updated successfully",
      data: getItemData(result),
    });
  } catch (error) {
    await removeImage(publicId);
    return handleError(error, resp, "Unable to update item");
  }
}
// DELETE - Soft Delete Item
async function handleItemDelete(req, resp) {
  try {
    const result = await Item.findOne({
      _id: req.params.id,
      userId: req.user.id,
      isActive: true,
    });
    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Item not found",
      });
    }
    result.isActive = false;
    await result.save();
    return resp.status(200).json({
      status: true,
      message: "Item deleted successfully",
    });
  } catch (error) {
    return handleError(error, resp, "Unable to delete item");
  }
}
// GET - Item Options
async function handleItemOptions(req, resp) {
  resp.set("Cache-Control", "no-store");
  return resp.status(200).json({
    status: true,
    message: "Item options found",
    data: {
      units,
      itemTypes,
      pageLimits,
      currencies,
      defaultUnit: DEFAULT_UNIT,
      defaultTaxRate: DEFAULT_TAX_RATE,
      defaultPageLimit: DEFAULT_PAGE_LIMIT,
      maxImageSize: MAX_IMAGE_SIZE,
      defaultItemType: "product",
    },
  });
}
// Export Controllers
module.exports = {
  handleItemInsert,
  handleItemGetAll,
  handleItemGetSingle,
  handleItemUpdate,
  handleItemDelete,
  handleItemOptions,
};