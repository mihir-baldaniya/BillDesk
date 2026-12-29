// Is file mein stock increase, stock decrease, insufficient stock validation aur stock movement history ka common logic rahega.
const Item = require("../models/Item");
const StockMovement = require("../models/StockMovement");

const stockInTypes = [
  "opening_stock",
  "stock_in",
  "invoice_cancelled",
];

const stockOutTypes = [
  "stock_out",
  "invoice_issued",
];

// Inventory Error
class InventoryError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "InventoryError";
    this.statusCode = statusCode;
  }
}

// Convert Quantity into Integer Units
function getQuantityUnits(quantity) {
  const units = Math.round(quantity * 1000);

  if (!Number.isSafeInteger(units)) {
    throw new InventoryError("Invalid stock quantity");
  }

  if (quantity !== units / 1000) {
    throw new InventoryError("Maximum 3 decimal places are allowed");
  }

  return units;
}

// Update Stock and Create Movement History
async function updateStock({
  userId,
  itemId,
  type,
  quantity,
  invoiceId = null,
  invoiceNumber = "",
  note = "",
  session,
}) {
  if (!session?.inTransaction()) {
    throw new Error("Inventory transaction is required");
  }

  if (!Number.isFinite(quantity)) {
    throw new InventoryError("Invalid stock quantity");
  }

  if (quantity <= 0) {
    throw new InventoryError("Quantity must be greater than zero");
  }

  const quantityUnits = getQuantityUnits(quantity);

  const isStockIn = stockInTypes.includes(type);
  const isStockOut = stockOutTypes.includes(type);

  if (!isStockIn && !isStockOut) {
    throw new InventoryError("Invalid stock movement type");
  }

  // Validate Invoice Reference
  const invoiceTypes = ["invoice_issued", "invoice_cancelled"];

  if (invoiceTypes.includes(type)) {
    if (!invoiceId) {
      throw new InventoryError("Invoice ID is required");
    }
  } else {
    invoiceId = null;
    invoiceNumber = "";
  }

  // Find Tracked Product
  const filter = {
    _id: itemId,
    userId,
    itemType: "product",
    trackStock: true,
  };

  if (type !== "invoice_cancelled") {
    filter.isActive = true;
  }

  const item = await Item.findOne(filter).session(session);

  if (!item) {
    throw new InventoryError(
      "Stock tracked product not found",
      404,
    );
  }

  // Allow Opening Stock Only Once
  if (type === "opening_stock") {
    const movement = await StockMovement.exists({
      userId,
      itemId,
    }).session(session);

    if (movement || item.stockQuantity !== 0) {
      throw new InventoryError(
        "Opening stock has already been initialized",
        409,
      );
    }
  }

  // Calculate Available Stock
  const previousStock = item.stockQuantity;
  const previousUnits = getQuantityUnits(previousStock);

  let currentUnits = previousUnits;

  if (isStockIn) {
    currentUnits += quantityUnits;
  } else {
    currentUnits -= quantityUnits;
  }

  if (currentUnits < 0) {
    throw new InventoryError(
      `Insufficient stock for ${item.name}`,
      409,
    );
  }

  if (!Number.isSafeInteger(currentUnits)) {
    throw new InventoryError("Stock quantity limit exceeded");
  }

  const currentStock = currentUnits / 1000;

  // Update Item Stock
  item.stockQuantity = currentStock;

  await item.save({ session });

  // Create Stock Movement
  const movement = new StockMovement({
    userId,
    itemId,
    itemName: item.name,
    type,
    quantity,
    previousStock,
    currentStock,
    invoiceId,
    invoiceNumber,
    note,
  });

  await movement.save({ session });

  return {
    item,
    movement,
  };
}

module.exports = {
  InventoryError,
  updateStock,
};