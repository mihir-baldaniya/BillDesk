// Imports
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FiPrinter } from "react-icons/fi";

// Components
import InvoicePreview from "./InvoicePreview";

// Styles
import "../styles/InvoicePrint.css";

// Get Invoice Printing Format
function getPrintFormat(paperSize) {
  if (paperSize === "58mm") return "58mm";
  if (paperSize === "80mm") return "80mm";

  return "a4";
}

// Remove Print Mode
function clearPrintMode() {
  document.body.classList.remove("invoice-printing");
}

// Print Invoice Component
function InvoicePrint({ invoice }) {
  const [error, setError] = useState("");

  // Restore Normal Page After Printing
  useEffect(() => {
    window.addEventListener("afterprint", clearPrintMode);

    return () => {
      window.removeEventListener("afterprint", clearPrintMode);
      clearPrintMode();
    };
  }, []);

  if (!invoice) return null;
  if (!invoice.businessInfo) return null;

  // Prepare Saved Business Information
  const business = {
    ...invoice.businessInfo,
    ...invoice.paymentInfo,
    signature: invoice.signature,
    documentLabel: invoice.documentLabel,
  };

  // Prepare Saved Invoice Items
  const items = (invoice.items ?? []).map((item) => ({
    ...item,
    lineTotal: item.totalAmount,
  }));

  // Prepare Saved Invoice Totals
  const savedTotals = invoice.totals ?? {};

  const totals = {
    ...savedTotals,
    discount: savedTotals.discountAmount,
    cgst: savedTotals.cgstAmount,
    sgst: savedTotals.sgstAmount,
    igst: savedTotals.igstAmount,
    total: savedTotals.totalAmount,
  };

  const printFormat = getPrintFormat(invoice.paperSize);

  // Open Browser Print Dialog
  function handlePrint() {
    setError("");

    document.body.classList.add("invoice-printing");

    try {
      window.print();
    } catch {
      clearPrintMode();
      setError("Unable to print invoice. Please try again.");
    }
  }

  return (
    <>
      {/* Print Invoice Button */}
      <button
        type="button"
        className="invoice-print-btn"
        onClick={handlePrint}
      >
        <FiPrinter size={18} />
        Print Invoice
      </button>

      {/* Print Error */}
      {error ? (
        <p className="invoice-print-error" role="alert">
          {error}
        </p>
      ) : null}

      {/* Separate Printable Invoice Document */}
      {createPortal(
        <div className={`invoice-print-root invoice-print-${printFormat}`}>
          <InvoicePreview
            invoice={invoice}
            business={business}
            items={items}
            totals={totals}
            desktopOnly={false}
          />
        </div>,
        document.body,
      )}
    </>
  );
}

export default InvoicePrint;