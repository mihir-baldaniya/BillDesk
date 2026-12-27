// Calculation Constants
const RATE_SCALE = 10000n;
const QUANTITY_SCALE = 1000000n;

// Get Currency Decimal Places
function getCurrencyDecimals(currency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits;
}

// Convert Decimal Value to Integer
function toScaledInteger(value, decimals) {
  const text = String(value).trim();

  if (/^\d+(\.\d*)?$/.test(text) === false) {
    throw new Error("Invalid numeric value");
  }

  const [whole, fraction = ""] = text.split(".");

  if (fraction.length > decimals) {
    throw new Error("Too many decimal places");
  }

  const scale = 10n ** BigInt(decimals);
  const decimal = fraction.padEnd(decimals, "0");
  const decimalValue = decimal === "" ? 0n : BigInt(decimal);

  const result = Number(BigInt(whole) * scale + decimalValue);

  if (Number.isSafeInteger(result) === false) {
    throw new Error("Invalid numeric amount");
  }

  return result;
}

// Convert Display Amount to Smallest Currency Unit
export function toMinorUnits(value, currency = "INR") {
  return toScaledInteger(value, getCurrencyDecimals(currency));
}

// Convert Stored Amount to Display Amount
export function fromMinorUnits(value, currency = "INR") {
  return value / 10 ** getCurrencyDecimals(currency);
}

// Format Currency Amount
export function formatCurrency(value, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).format(fromMinorUnits(value, currency));
}

// Convert Percentage to Basis Points
export function toBasisPoints(value) {
  const rate = toScaledInteger(value === "" ? 0 : value ?? 0, 2);

  if (rate > 10000) {
    throw new Error("Percentage cannot exceed 100");
  }

  return rate;
}

// Round Integer Division
function roundDivision(amount, divisor) {
  return (amount + divisor / 2n) / divisor;
}

// Convert BigInt Amount to Safe Number
function toMoney(amount) {
  const value = Number(amount);

  if (Number.isSafeInteger(value) === false) {
    throw new Error("Invalid monetary amount");
  }

  if (value < 0) {
    throw new Error("Invalid monetary amount");
  }

  return value;
}

// Convert Decimal Quantity
function scaleQuantity(quantity) {
  const value = String(quantity);

  if (/^\d+(\.\d{1,6})?$/.test(value) === false) {
    throw new Error("Invalid quantity");
  }

  if (quantity <= 0) {
    throw new Error("Quantity must be greater than zero");
  }

  const [whole, decimal = ""] = value.split(".");

  return (
    BigInt(whole) * QUANTITY_SCALE +
    BigInt(decimal.padEnd(6, "0"))
  );
}

// Prepare Invoice Items for Backend
export function prepareInvoiceItems(items, currency = "INR") {
  return items.map((item) => ({
    itemId: item.itemId ?? null,
    description: item.description,
    quantity: Number(item.quantity),
    unit: item.unit,
    rate: toMinorUnits(item.rate, currency),
    discountRate: toBasisPoints(item.discountRate),
    taxRate: toBasisPoints(item.taxRate),
    hsnSacCode: item.hsnSacCode ?? "",
    additionalFields: item.additionalFields ?? {},
  }));
}

// Calculate Single Invoice Item
function calculateItem(item, taxMode, taxPricing) {
  // Calculate Subtotal
  const subtotal = roundDivision(
    scaleQuantity(item.quantity) * BigInt(item.rate),
    QUANTITY_SCALE,
  );

  // Calculate Discount
  const discountAmount = roundDivision(
    subtotal * BigInt(item.discountRate),
    RATE_SCALE,
  );

  const discountedAmount = subtotal - discountAmount;
  const taxRate = taxMode === "none" ? 0 : item.taxRate;

  // Calculate Tax
  let taxableAmount = discountedAmount;
  let taxAmount = 0n;

  if (taxPricing === "inclusive") {
    taxableAmount = roundDivision(
      discountedAmount * RATE_SCALE,
      RATE_SCALE + BigInt(taxRate),
    );

    taxAmount = discountedAmount - taxableAmount;
  } else {
    taxAmount = roundDivision(
      taxableAmount * BigInt(taxRate),
      RATE_SCALE,
    );
  }

  // Calculate GST Amounts
  let cgstAmount = 0n;
  let sgstAmount = 0n;
  let igstAmount = 0n;

  if (taxMode === "cgst-sgst") {
    cgstAmount = taxAmount / 2n;
    sgstAmount = taxAmount - cgstAmount;
  }

  if (taxMode === "igst") {
    igstAmount = taxAmount;
  }

  // Return Calculated Item
  return {
    ...item,
    taxRate,
    subtotal: toMoney(subtotal),
    discountAmount: toMoney(discountAmount),
    taxableAmount: toMoney(taxableAmount),
    cgstAmount: toMoney(cgstAmount),
    sgstAmount: toMoney(sgstAmount),
    igstAmount: toMoney(igstAmount),
    taxAmount: toMoney(taxAmount),
    totalAmount: toMoney(taxableAmount + taxAmount),
  };
}

// Calculate Complete Invoice Preview
export function calculateInvoicePreview(
  items,
  taxMode = "none",
  taxPricing = "exclusive",
  currency = "INR",
) {
  // Validate Tax Settings
  if (["none", "cgst-sgst", "igst"].includes(taxMode) === false) {
    throw new Error("Invalid tax mode");
  }

  if (["inclusive", "exclusive"].includes(taxPricing) === false) {
    throw new Error("Invalid tax pricing");
  }

  // Prepare and Calculate Invoice Items
  const preparedItems = prepareInvoiceItems(items, currency);

  const calculatedItems = preparedItems.map((item) =>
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

  // Combine Invoice Totals
  for (const item of calculatedItems) {
    totals.subtotal += item.subtotal;
    totals.discountAmount += item.discountAmount;
    totals.taxableAmount += item.taxableAmount;
    totals.cgstAmount += item.cgstAmount;
    totals.sgstAmount += item.sgstAmount;
    totals.igstAmount += item.igstAmount;
    totals.totalTax += item.taxAmount;
    totals.totalAmount += item.totalAmount;
  }

  // Validate Final Amounts
  for (const amount of Object.values(totals)) {
    if (Number.isSafeInteger(amount) === false) {
      throw new Error("Invalid invoice total");
    }
  }

  return {
    items: calculatedItems,
    totals,
  };
}