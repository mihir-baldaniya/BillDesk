// This service contains the actual invoice number generation logic.
const InvoiceCounter = require("../models/InvoiceCounter");

// Generate a Unique Invoice Number
const generateInvoiceNumber = async (invoiceYear, prefix = "INVOICE") => {
  const invoicePrefix = String(prefix).trim().toUpperCase();

  // Validate Invoice Prefix
  if (!/^[A-Z0-9]{1,12}$/.test(invoicePrefix)) {
    throw new Error("Invalid invoice prefix");
  }

  // Validate Invoice Year
  if (
    !Number.isInteger(invoiceYear) ||
    invoiceYear < 1000 ||
    invoiceYear > 9999
  ) {
    throw new Error("Invalid invoice year");
  }

  // Atomically Increase the Annual Invoice Sequence
  const increaseCounter = () => {
    return InvoiceCounter.findOneAndUpdate(
      { _id: invoiceYear },
      { $inc: { sequence: 1 } },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: false,
      },
    );
  };

  let counter;

  try {
    counter = await increaseCounter();
  } catch (error) {
    // Retry if two requests create the annual counter simultaneously
    if (error.code !== 11000) {
      throw error;
    }

    counter = await increaseCounter();
  }

  // Validate Generated Sequence
  const invoiceSequence = counter.sequence;

  if (!Number.isSafeInteger(invoiceSequence) || invoiceSequence < 1) {
    throw new Error("Invalid invoice sequence");
  }

  // Format Sequence with Leading Zeros
  const formattedSequence = String(invoiceSequence).padStart(6, "0");

  // Generate Final Invoice Number
  const invoiceNumber = `${invoicePrefix}-${invoiceYear}-${formattedSequence}`;

  // Return Invoice Identification Details
  return {
    invoiceNumber,
    invoicePrefix,
    invoiceYear,
    invoiceSequence,
  };
};

// Export Invoice Number Service
module.exports = {
  generateInvoiceNumber,
};
