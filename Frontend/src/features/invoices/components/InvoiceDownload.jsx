// Imports
import { useState } from "react";
import { FiDownload } from "react-icons/fi";

// Invoice API
import { downloadInvoicePdf } from "../services/invoiceApi";

// Styles
import "../styles/InvoiceDownload.css";

function InvoiceDownload({
  invoice,
  token,
  disabled = false,
  onError,
}) {
  // Download State
  const [downloading, setDownloading] = useState(false);

  // Download Invoice PDF
  async function handleDownload() {
    if (downloading) return;

    setDownloading(true);
    onError("");

    try {
      // Get Generated PDF
      const pdf = await downloadInvoicePdf(invoice._id, token);

      // Create Temporary File URL
      const url = URL.createObjectURL(pdf);

      // Download PDF
      const link = document.createElement("a");

      link.href = url;
      link.download = `${invoice.invoiceNumber}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Release Temporary URL
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      onError(error.message ?? "Unable to download invoice");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <button
      type="button"
      className="invoice-download-btn"
      disabled={disabled ? true : downloading}
      onClick={handleDownload}
    >
      <FiDownload />
      {downloading ? "Generating PDF..." : "Download PDF"}
    </button>
  );
}

export default InvoiceDownload;