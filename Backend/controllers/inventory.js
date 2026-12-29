const mongoose = require("mongoose");
const Item = require("../models/Item");
const StockMovement = require("../models/StockMovement");
const { updateStock } = require("../services/inventoryService");

// Common Error Handling
function handleError(resp, error, message) {
  if (error.name === "InventoryError") {
    return resp.status(error.statusCode).json({
      status: false,
      message: error.message,
    });
  }

  if (error.name === "CastError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid item ID",
    });
  }

  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid inventory information",
    });
  }

  if (error.name === "VersionError") {
    return resp.status(409).json({
      status: false,
      message: "Stock has changed. Please try again",
    });
  }

  console.error(message, error.name);

  return resp.status(500).json({
    status: false,
    message,
  });
}

// GET - All Inventory Items
async function handleInventoryGetAll(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;
    const { search = "", stockStatus = "all" } = req.query;

    let page = Number(req.query.page ?? 1);
    const limit = 10;

    if (!Number.isSafeInteger(page) || page < 1) {
      return resp.status(400).json({
        status: false,
        message: "Invalid page number",
      });
    }

    const inventoryFilter = {
      userId,
      itemType: "product",
      trackStock: true,
      isActive: true,
    };

    const filter = { ...inventoryFilter };

    // Search Filter
    if (typeof search !== "string" || search.length > 100) {
      return resp.status(400).json({
        status: false,
        message: "Invalid search",
      });
    }

    if (search.trim()) {
      const searchText = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.name = {
        $regex: searchText,
        $options: "i",
      };
    }

    // Stock Status Filters
    const stockFilters = {
      all: {},

      in_stock: {
        $expr: {
          $gt: ["$stockQuantity", "$lowStockThreshold"],
        },
      },

      low_stock: {
        stockQuantity: { $gt: 0 },
        $expr: {
          $lte: ["$stockQuantity", "$lowStockThreshold"],
        },
      },

      out_of_stock: {
        stockQuantity: 0,
      },
    };

    if (!Object.hasOwn(stockFilters, stockStatus)) {
      return resp.status(400).json({
        status: false,
        message: "Invalid stock status",
      });
    }

    Object.assign(filter, stockFilters[stockStatus]);

    // Inventory Summary
    const totalProducts = await Item.countDocuments(
      inventoryFilter,
    );

    const inStock = await Item.countDocuments({
      ...inventoryFilter,
      ...stockFilters.in_stock,
    });

    const lowStock = await Item.countDocuments({
      ...inventoryFilter,
      ...stockFilters.low_stock,
    });

    const outOfStock = await Item.countDocuments({
      ...inventoryFilter,
      ...stockFilters.out_of_stock,
    });

    // Pagination
    const totalItems = await Item.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    page = Math.min(page, totalPages);

    // Get Inventory Items
    const result = await Item.find(filter)
      .select(
        "name description rate unit stockQuantity lowStockThreshold trackStock itemType",
      )
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return resp.status(200).json({
      status: true,
      message: "Inventory fetched successfully",
      data: result,

      summary: {
        totalProducts,
        inStock,
        lowStock,
        outOfStock,
      },

      pagination: {
        currentPage: page,
        limit,
        totalItems,
        totalPages,
      },
    });
  } catch (error) {
    return handleError(resp, error, "Unable to fetch inventory");
  }
}

// GET - Stock Movement History
async function handleStockHistory(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;
    const { id } = req.params;

    let page = Number(req.query.page ?? 1);
    const limit = 10;

    if (!Number.isSafeInteger(page) || page < 1) {
      return resp.status(400).json({
        status: false,
        message: "Invalid page number",
      });
    }

    const item = await Item.findOne({
      _id: id,
      userId,
    }).select("name stockQuantity unit");

    if (!item) {
      return resp.status(404).json({
        status: false,
        message: "Item not found",
      });
    }

    const filter = {
      userId,
      itemId: id,
    };

    const totalItems = await StockMovement.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    page = Math.min(page, totalPages);

    const result = await StockMovement.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return resp.status(200).json({
      status: true,
      message: "Stock history fetched successfully",

      item,
      data: result,

      pagination: {
        currentPage: page,
        limit,
        totalItems,
        totalPages,
      },
    });
  } catch (error) {
    return handleError(resp, error, "Unable to fetch stock history");
  }
}

// Common Stock Adjustment
async function handleStockAdjustment(req, resp, type) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { quantity, note = "" } = req.body ?? {};

    if (!Number.isFinite(quantity)) {
      return resp.status(400).json({
        status: false,
        message: "Invalid quantity",
      });
    }

    if (quantity <= 0) {
      return resp.status(400).json({
        status: false,
        message: "Quantity must be greater than zero",
      });
    }

    if (typeof note !== "string" || note.length > 500) {
      return resp.status(400).json({
        status: false,
        message: "Invalid note",
      });
    }

    // Update Stock Using Transaction
    const result = await mongoose.connection.transaction(
      async (session) => {
        return updateStock({
          userId,
          itemId: id,
          type,
          quantity,
          note: note.trim(),
          session,
        });
      },
    );

    let message = "Stock removed successfully";

    if (type === "stock_in") {
      message = "Stock added successfully";
    }

    return resp.status(200).json({
      status: true,
      message,

      data: {
        item: result.item,
        movement: result.movement,
      },
    });
  } catch (error) {
    return handleError(resp, error, "Unable to update stock");
  }
}

// POST - Add Stock
function handleStockIn(req, resp) {
  return handleStockAdjustment(req, resp, "stock_in");
}

// POST - Remove Stock
function handleStockOut(req, resp) {
  return handleStockAdjustment(req, resp, "stock_out");
}

module.exports = {
  handleInventoryGetAll,
  handleStockHistory,
  handleStockIn,
  handleStockOut,
};