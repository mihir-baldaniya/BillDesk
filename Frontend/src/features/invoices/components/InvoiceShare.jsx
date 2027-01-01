// Imports
import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { FiShare2, FiFileText, FiChevronRight } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { SiGmail } from "react-icons/si";
// Global Confirmation
import { useConfirm } from "../../../app/providers/ConfirmProvider";
// API Services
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
  const confirm = useConfirm();
  // Modal States
  const [show, setShow] = useState(false);
  const [confirmingEmail, setConfirmingEmail] = useState(false);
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
  const customer = invoice.clientInfo ?? {};
  const phone = customer.phone ?? "";
  const email = customer.email ?? "";
  const busy = loading || sending || confirmingEmail;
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
        setError(error.message || "Unable to prepare invoice PDF");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadPdf();
    return () => {
      active = false;
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [show, invoiceId, invoiceNumber, token]);
  // Open Share Modal
  function handleOpen() {
    if (disabled || sending || confirmingEmail) return;
    setPdfFile(null);
    setPdfUrl("");
    setError("");
    setSuccess("");
    setLoading(true);
    setShow(true);
  }
  // Close Share Modal
  function handleClose() {
    if (sending || confirmingEmail) return;
    setShow(false);
    setPdfFile(null);
    setPdfUrl("");
    setSuccess("");
    setError("");
    setLoading(false);
  }
  // Share Invoice Using Native Menu
  async function handleWhatsAppShare() {
    if (busy || !pdfFile) return;
    setError("");
    setSuccess("");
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
  // Download PDF and Open WhatsApp Chat
  function handleWhatsAppFallback() {
    if (busy || !pdfFile) return;
    setError("");
    setSuccess("");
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
      setError(error.message || "Unable to share invoice");
    }
  }
  // Prepare Email Confirmation
  function handleEmailShare() {
    if (busy) return;
    setError("");
    setSuccess("");
    if (!email) {
      setError("Customer email is not available");
      return;
    }
    // Close Share Modal Before Confirmation
    setConfirmingEmail(true);
  }
  // Confirm and Send Invoice Email
  async function handleEmailConfirmation() {
    if (!confirmingEmail) return;
    try {
      const confirmed = await confirm({
        type: "info",
        title: "Send invoice?",
        message: `Are you sure you want to send this invoice PDF to ${email}?`,
        confirmText: "Send email",
        cancelText: "Cancel",
      });
      if (!confirmed) return;
      setSending(true);
      setConfirmingEmail(false);
      const result = await shareInvoiceEmail(invoiceId, token);
      if (!result.status) {
        setError(
          result.message || "Unable to send invoice email",
        );
        return;
      }
      setSuccess(
        result.message || "Invoice email submitted",
      );
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to send invoice email",
      );
    } finally {
      setSending(false);
      setConfirmingEmail(false);
    }
  }
  // Frontend UI
  return (
    <>
      {/* Share Invoice Button */}
      <button
        type="button"
        className="invoice-share-btn"
        disabled={disabled || sending || confirmingEmail}
        onClick={handleOpen}
      >
        <FiShare2 aria-hidden="true" />
        Share Invoice
      </button>
      {/* Share Modal */}
      <Modal
        show={show && !confirmingEmail}
        onHide={handleClose}
        onExited={handleEmailConfirmation}
        centered
        backdrop={sending ? "static" : true}
        keyboard={!sending}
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
            <div className="invoice-share-file">
              <FiFileText aria-hidden="true" />
              <div>
                <strong>{invoiceNumber}.pdf</strong>
                <span>PDF Document</span>
              </div>
            </div>
          </div>
          {/* Native WhatsApp Sharing */}
          <button
            type="button"
            className="invoice-share-option"
            disabled={busy || !pdfFile || !phone}
            onClick={handleWhatsAppShare}
          >
            <FaWhatsapp
              className="invoice-share-whatsapp"
              aria-hidden="true"
            />
            <div className="invoice-share-option-info">
              <strong>WhatsApp</strong>
              <span>
                {phone || "Mobile number not available"}
              </span>
            </div>
            <FiChevronRight aria-hidden="true" />
          </button>
          {/* Manual WhatsApp Sharing */}
          <button
            type="button"
            className="invoice-share-option"
            disabled={busy || !pdfFile || !phone}
            onClick={handleWhatsAppFallback}
          >
            <FiFileText aria-hidden="true" />
            <div className="invoice-share-option-info">
              <strong>Download & Open Chat</strong>
              <span>Attach PDF manually in WhatsApp</span>
            </div>
            <FiChevronRight aria-hidden="true" />
          </button>
          {/* Email Sharing */}
          <button
            type="button"
            className="invoice-share-option"
            disabled={busy || !email}
            onClick={handleEmailShare}
          >
            <SiGmail
              className="invoice-share-email"
              aria-hidden="true"
            />
            <div className="invoice-share-option-info">
              <strong>Email</strong>
              <span>{email || "Email not available"}</span>
            </div>
            <FiChevronRight aria-hidden="true" />
          </button>
          {/* Sharing Status */}
          {sending && (
            <p className="invoice-share-loading" role="status">
              Please wait...
            </p>
          )}
          {/* Success Message */}
          {success && (
            <p className="invoice-share-success" role="status">
              {success}
            </p>
          )}
          {/* Error Message */}
          {error && (
            <p className="invoice-share-error" role="alert">
              {error}
            </p>
          )}
        </Modal.Body>
      </Modal>
    </>
  );
}
export default InvoiceShare;