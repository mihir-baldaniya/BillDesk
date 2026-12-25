const Item = require("../models/Item");
const cloudinary = require("../config/cloudinary");
const { randomUUID } = require("crypto");

const {
  units,
  pageLimits,
  DEFAULT_UNIT,
  DEFAULT_TAX_RATE,
  DEFAULT_PAGE_LIMIT,
  MAX_IMAGE_SIZE,
} = require("../constants/itemOptions");

// Prepare Item Data
function getItemFields(body) {
  return {
    name: body.name,
    description: body.description || "",
    rate: String(body.rate ?? "").trim() || undefined,
    unit: body.unit || DEFAULT_UNIT,
    taxRate: body.taxRate || DEFAULT_TAX_RATE,
    hsnSacCode: body.hsnSacCode || "",
  };
}

// Upload Image to Cloudinary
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
        if (error) {
          reject(error);
        } else {
          resolve(result.public_id);
        }
      },
    );

    stream.end(file.buffer);
  });
}

// Remove Unused Cloudinary Image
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
    console.error("Unable to remove unused item image");
  }
}

// Generate Temporary Image URL
function getImageUrl(publicId) {
  let imageUrl = "";

  if (publicId) {
    imageUrl = cloudinary.utils.private_download_url(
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

  return imageUrl;
}

// Return Item Information
function getItemData(item) {
  return {
    _id: item._id,
    name: item.name,
    description: item.description,
    rate: item.rate,
    unit: item.unit,
    taxRate: item.taxRate,
    hsnSacCode: item.hsnSacCode,
    imageUrl: getImageUrl(item.imagePublicId),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

// Handle API Errors
function handleError(error, resp, message) {
  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid item information",
    });
  }

  if (error.name === "CastError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid item information",
    });
  }

  if (error.name === "VersionError") {
    return resp.status(409).json({
      status: false,
      message: "Item information changed. Please try again",
    });
  }

  return resp.status(500).json({
    status: false,
    message: message,
  });
}

// POST - Add New Item
async function handleItemInsert(req, resp) {
  let publicId = "";

  try {
    const result = new Item({
      ...getItemFields(req.body || {}),
      userId: req.user.id,
    });

    await result.validate();

    if (req.file) {
      publicId = `billdesk/items/${req.user.id}/${randomUUID()}`;

      result.imagePublicId = await uploadImage(
        req.file,
        publicId,
      );
    }

    await result.save();

    return resp.status(201).json({
      status: true,
      message: "Item created successfully",
    });
  } catch (error) {
    await removeImage(publicId);

    return handleError(
      error,
      resp,
      "Unable to create item",
    );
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

    // Search by Name or Price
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

      const searchPrice = Number(search);

      if (Number.isFinite(searchPrice)) {
        filter.$or.push({
          rate: searchPrice,
        });
      }
    }

    // Calculate Pagination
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

    const data = result.map(getItemData);

    resp.set("Cache-Control", "no-store");

    return resp.status(200).json({
      status: true,
      message: "Items found successfully",
      data: data,

      pagination: {
        currentPage: page,
        limit: limit,
        totalItems: totalItems,
        totalPages: totalPages,
      },
    });
  } catch (error) {
    return handleError(
      error,
      resp,
      "Unable to fetch items",
    );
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
    return handleError(
      error,
      resp,
      "Unable to fetch item",
    );
  }
}

// PUT - Update Item
async function handleItemUpdate(req, resp) {
  let publicId = "";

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

    const oldImage = result.imagePublicId;

    result.set(getItemFields(req.body || {}));

    await result.validate();

    // Replace Image
    if (req.file) {
      publicId = `billdesk/items/${req.user.id}/${randomUUID()}`;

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
    });
  } catch (error) {
    await removeImage(publicId);

    return handleError(
      error,
      resp,
      "Unable to update item",
    );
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
    return handleError(
      error,
      resp,
      "Unable to delete item",
    );
  }
}

// GET - Item Options
async function handleItemOptions(req, resp) {
  return resp.status(200).json({
    status: true,
    message: "Item options found",

    data: {
      units,
      pageLimits,
      defaultUnit: DEFAULT_UNIT,
      defaultTaxRate: DEFAULT_TAX_RATE,
      defaultPageLimit: DEFAULT_PAGE_LIMIT,
      maxImageSize: MAX_IMAGE_SIZE,
    },
  });
}

module.exports = {
  handleItemInsert,
  handleItemGetAll,
  handleItemGetSingle,
  handleItemUpdate,
  handleItemDelete,
  handleItemOptions,
};



// Function	Work
// getItemFields()	Accept only allowed product fields
// uploadImage()	Upload image to Cloudinary
// removeImage()	Remove unused Cloudinary image
// getImageUrl()	Generate temporary image URL
// getItemData()	Return required item information
// handleError()	Common API error handling
// handleItemInsert()	Create new item
// handleItemGetAll()	Search and pagination
// handleItemGetSingle()	Fetch individual item
// handleItemUpdate()	Update item and replace image if selected
// handleItemDelete()	Soft delete item
// handleItemOptions()	Provide units and pagination options