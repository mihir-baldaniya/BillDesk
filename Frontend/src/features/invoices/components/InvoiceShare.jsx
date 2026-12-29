// Imports
import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { FiShare2, FiFileText, FiChevronRight } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { SiGmail } from "react-icons/si";

// APIs
import {
  downloadInvoicePdf,
  shareInvoiceEmail,
} from "../services/invoiceApi";

// Utilities
import {
  createInvoiceFile,
  canShareInvoice,
  shareInvoiceFile,
  downloadInvoiceFile,
  openCustomerWhatsApp,
} from "../utils/invoiceShare";

// Styles
import "../styles/InvoiceShare.css";

function InvoiceShare({ invoice, token, disabled = false }) {
  // Modal State
  const [show, setShow] = useState(false);

  // PDF States
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfUrl, setPdfUrl] = useState("");

  // Sharing States
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // Invoice Information
  const invoiceId = invoice._id;
  const invoiceNumber = invoice.invoiceNumber;

  // Customer Information
  const customer = invoice.clientInfo ?? {};
  const phone = customer.phone ?? "";
  const email = customer.email ?? "";

  // Prepare Invoice PDF
  useEffect(() => {
    if (!show) return;

    let active = true;
    let previewUrl = "";

    async function loadPdf() {
      setLoading(true);

      try {
        const pdf = await downloadInvoicePdf(invoiceId, token);

        if (!active) return;

        const file = createInvoiceFile(pdf, invoiceNumber);

        previewUrl = URL.createObjectURL(file);

        setPdfFile(file);
        setPdfUrl(previewUrl);
      } catch (error) {
        if (!active) return;

        setError(error.message ?? "Unable to prepare invoice PDF");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPdf();

    // Release PDF Preview
    return () => {
      active = false;

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [show, invoiceId, invoiceNumber, token]);

  // Open Share Modal
  function handleOpen() {
    setPdfFile(null);
    setPdfUrl("");
    setError("");
    setSuccess("");
    setLoading(true);
    setShow(true);
  }

  // Close Share Modal
  function handleClose() {
    if (sending) return;

    setShow(false);
    setPdfFile(null);
    setPdfUrl("");
    setSuccess("");
    setError("");
  }

  // Share Invoice Using Native Menu
  async function handleWhatsAppShare() {
    setError("");
    setSuccess("");

    if (!pdfFile) return;

    if (!canShareInvoice(pdfFile)) {
      handleWhatsAppFallback();
      return;
    }

    setSending(true);

    try {
      await shareInvoiceFile(pdfFile);
    } catch (error) {
      if (error.name !== "AbortError") {
        setError(
          "Unable to share PDF. Please use the download option.",
        );
      }
    } finally {
      setSending(false);
    }
  }

  // Download PDF and Open Customer Chat
  function handleWhatsAppFallback() {
    setError("");
    setSuccess("");

    if (!pdfFile) return;

    if (!phone) {
      setError("Customer mobile number is not available");
      return;
    }

    try {
      downloadInvoiceFile(pdfFile);

      openCustomerWhatsApp(phone);

      setSuccess(
        "Attach the downloaded PDF in the customer's WhatsApp chat.",
      );
    } catch (error) {
      setError(error.message);
    }
  }

  // Send Invoice by Email
  async function handleEmailShare() {
    setError("");
    setSuccess("");

    if (!email) {
      setError("Customer email is not available");
      return;
    }

    const confirmed = window.confirm(
      `Send invoice PDF to ${email}?`,
    );

    if (!confirmed) return;

    setSending(true);

    try {
      const result = await shareInvoiceEmail(invoiceId, token);

      setSuccess(result.message ?? "Invoice email submitted");
    } catch (error) {
      setError(
        error.response?.data?.message ??
          "Unable to send invoice email",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* Share Invoice Button */}
      <button
        type="button"
        className="invoice-share-btn"
        disabled={disabled}
        onClick={handleOpen}
      >
        <FiShare2 />
        Share Invoice
      </button>

      {/* Share Modal */}
      <Modal
        show={show}
        onHide={handleClose}
        centered
        className="invoice-share-modal"
      >
        <Modal.Header closeButton={!sending}>
          <Modal.Title>Share Invoice</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {/* PDF Preview */}
          <div className="invoice-share-preview">
            {loading ? (
              <p className="invoice-share-loading">
                Preparing invoice PDF...
              </p>
            ) : pdfUrl ? (
              <iframe
                src={pdfUrl}
                title="Invoice PDF Preview"
                className="invoice-share-pdf"
              />
            ) : null}

            {/* PDF File Information */}
            <div className="invoice-share-file">
              <FiFileText />

              <div>
                <strong>{invoiceNumber}.pdf</strong>
                <span>PDF Document</span>
              </div>
            </div>
          </div>

          {/* WhatsApp Sharing */}
          <button
            type="button"
            className="invoice-share-option"
            disabled={loading || sending || !pdfFile || !phone}
            onClick={handleWhatsAppShare}
          >
            <FaWhatsapp className="invoice-share-whatsapp" />

            <div className="invoice-share-option-info">
              <strong>WhatsApp</strong>
              <span>{phone || "Mobile number not available"}</span>
            </div>

            <FiChevronRight />
          </button>

          {/* Manual WhatsApp Sharing */}
          <button
            type="button"
            className="invoice-share-option"
            disabled={loading || sending || !pdfFile || !phone}
            onClick={handleWhatsAppFallback}
          >
            <FiFileText />

            <div className="invoice-share-option-info">
              <strong>Download & Open Chat</strong>
              <span>Attach PDF manually in WhatsApp</span>
            </div>

            <FiChevronRight />
          </button>

          {/* Email Sharing */}
          <button
            type="button"
            className="invoice-share-option"
            disabled={loading || sending || !email}
            onClick={handleEmailShare}
          >
            <SiGmail className="invoice-share-email" />

            <div className="invoice-share-option-info">
              <strong>Email</strong>
              <span>{email || "Email not available"}</span>
            </div>

            <FiChevronRight />
          </button>

          {/* Success Message */}
          {success ? (
            <p className="invoice-share-success" role="status">
              {success}
            </p>
          ) : null}

          {/* Error Message */}
          {error ? (
            <p className="invoice-share-error" role="alert">
              {error}
            </p>
          ) : null}
        </Modal.Body>
      </Modal>
    </>
  );
}

export default InvoiceShare;