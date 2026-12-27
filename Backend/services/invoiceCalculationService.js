// Calculation Constants
const RATE_SCALE = 10000n;
const QUANTITY_SCALE = 1000000n;

// Round an Integer Division
// Used to round amounts to the nearest smallest currency unit.
const roundDivision = (amount, divisor) => {
  return (amount + divisor / 2n) / divisor;
};

// Convert Calculated Amount to a Safe Number
const toMoney = (amount) => {
  const value = Number(amount);

  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("Invalid monetary amount");
  }

  return value;
};

// Validate Percentage Values
// Example: 18% = 1800 basis points.
const isValidRate = (value) => {
  return Number.isInteger(value) && value >= 0 && value <= 10000;
};

// Convert Decimal Quantity to an Integer
// Supports up to six decimal places without floating-point calculations.
const scaleQuantity = (quantity) => {
  const value = String(quantity);

  if (
    typeof quantity !== "number" ||
    !/^\d+(\.\d{1,6})?$/.test(value) ||
    quantity <= 0
  ) {
    throw new Error("Invalid item quantity");
  }

  const [whole, decimal = ""] = value.split(".");

  return BigInt(whole) * QUANTITY_SCALE + BigInt(decimal.padEnd(6, "0"));
};

// Calculate Individual Invoice Item
const calculateItem = (item, taxMode, taxPricing) => {
  const { quantity = 1, rate, discountRate = 0, taxRate = 0 } = item;

  // Validate Item Rate and Percentages
  if (!Number.isSafeInteger(rate) || rate < 0) {
    throw new Error("Invalid item rate");
  }

  if (!isValidRate(discountRate)) {
    throw new Error("Invalid discount rate");
  }

  if (!isValidRate(taxRate)) {
    throw new Error("Invalid tax rate");
  }

  // Disable GST for Non-GST Invoices
  const appliedTaxRate = taxMode === "none" ? 0 : taxRate;

  // Calculate Item Subtotal
  const subtotal = roundDivision(
    scaleQuantity(quantity) * BigInt(rate),
    QUANTITY_SCALE,
  );

  // Calculate Item Discount
  const discountAmount = roundDivision(
    subtotal * BigInt(discountRate),
    RATE_SCALE,
  );

  const discountedAmount = subtotal - discountAmount;

  // Initialize Tax Calculation
  let taxableAmount = discountedAmount;
  let taxAmount = 0n;

  // Calculate Tax-Inclusive Pricing
  if (taxPricing === "inclusive") {
    taxableAmount = roundDivision(
      discountedAmount * RATE_SCALE,
      RATE_SCALE + BigInt(appliedTaxRate),
    );

    taxAmount = discountedAmount - taxableAmount;
  }

  // Calculate Tax-Exclusive Pricing
  else {
    taxAmount = roundDivision(
      taxableAmount * BigInt(appliedTaxRate),
      RATE_SCALE,
    );
  }

  // Initialize GST Amounts
  let cgstAmount = 0n;
  let sgstAmount = 0n;
  let igstAmount = 0n;

  // Calculate CGST and SGST
  if (taxMode === "cgst-sgst") {
    cgstAmount = taxAmount / 2n;
    sgstAmount = taxAmount - cgstAmount;
  }

  // Calculate IGST
  if (taxMode === "igst") {
    igstAmount = taxAmount;
  }

  // Calculate Final Item Amount
  const totalAmount = taxableAmount + taxAmount;

  // Return Calculated Item Information
  return {
    itemId: item.itemId,
    description: item.description,
    quantity,
    unit: item.unit,
    rate,
    hsnSacCode: item.hsnSacCode,
    additionalFields: item.additionalFields,

    discountRate,
    taxRate: appliedTaxRate,

    subtotal: toMoney(subtotal),
    discountAmount: toMoney(discountAmount),
    taxableAmount: toMoney(taxableAmount),
    cgstAmount: toMoney(cgstAmount),
    sgstAmount: toMoney(sgstAmount),
    igstAmount: toMoney(igstAmount),
    taxAmount: toMoney(taxAmount),
    totalAmount: toMoney(totalAmount),
  };
};

// Calculate Complete Invoice
const calculateInvoice = (
  items,
  taxMode = "none",
  taxPricing = "exclusive",
) => {
  // Validate Invoice Items
  if (!Array.isArray(items)) {
    throw new Error("Invalid invoice items");
  }

  // Validate Tax Mode
  if (!["none", "cgst-sgst", "igst"].includes(taxMode)) {
    throw new Error("Invalid tax mode");
  }

  // Validate Tax Pricing
  if (!["inclusive", "exclusive"].includes(taxPricing)) {
    throw new Error("Invalid tax pricing");
  }

  // Calculate All Invoice Items
  const calculatedItems = items.map((item) =>
    calculateItem(item, taxMode, taxPricing),
  );

  // Initialize Invoice Totals
  const totals = {
    subtotal: 0,
    discountAmount: 0,
    taxableAmount: 0,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: 0,
    totalTax: 0,
    totalAmount: 0,
  };

  // Combine All Calculated Item Amounts
  calculatedItems.forEach((item) => {
    totals.subtotal += item.subtotal;
    totals.discountAmount += item.discountAmount;
    totals.taxableAmount += item.taxableAmount;
    totals.cgstAmount += item.cgstAmount;
    totals.sgstAmount += item.sgstAmount;
    totals.igstAmount += item.igstAmount;
    totals.totalTax += item.taxAmount;
    totals.totalAmount += item.totalAmount;
  });

  // Validate Final Invoice Amounts
  Object.values(totals).forEach((amount) => {
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new Error("Invalid invoice total");
    }
  });

  // Return Final Invoice Calculation
  return {
    items: calculatedItems,
    totals,
  };
};

// Export Invoice Calculation Service
module.exports = {
  calculateInvoice,
};


// Function	Responsibility
// roundDivision()	Rounds integer division accurately
// toMoney()	Converts calculated amounts into safe JavaScript numbers
// isValidRate()	Validates discount and tax percentages
// scaleQuantity()	Handles decimal quantities accurately
// calculateItem()	Calculates a single product or service
// calculateInvoice()	Calculates all items and final invoice totals