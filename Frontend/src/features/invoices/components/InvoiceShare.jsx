// Imports
import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { FiShare2, FiFileText, FiChevronRight } from "react-icons/fi";
import { SiWhatsapp, SiGmail } from "react-icons/si";

// Invoice APIs
import {
  downloadInvoicePdf,
  shareInvoiceEmail,
} from "../services/invoiceApi";

// Styles
import "../styles/InvoiceShare.css";

function InvoiceShare({ invoice, token, disabled = false }) {
  // Share Modal States
  const [show, setShow] = useState(false);
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [success, setSuccess] = useState("");

  // Customer Information
  const customerEmail = invoice.clientInfo?.email ?? "";
  const customerPhone = invoice.clientInfo?.phone ?? "";
  const filename = `${invoice.invoiceNumber}.pdf`;

  // Generate PDF Preview
  useEffect(() => {
    if (show === false) return;

    let active = true;
    let url = "";

    async function loadPdf() {
      setLoading(true);
      setPreviewError("");

      try {
        const pdf = await downloadInvoicePdf(invoice._id, token);

        if (active === false) return;

        url = URL.createObjectURL(pdf);
        setPdfUrl(url);
      } catch (error) {
        if (active === false) return;

        setPreviewError(error.message ?? "Unable to load PDF preview");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPdf();

    return () => {
      active = false;

      if (url) URL.revokeObjectURL(url);
    };
  }, [show, invoice._id, token]);

  // Open Share Modal
  function handleOpen() {
    setError("");
    setSuccess("");
    setPdfUrl("");
    setPreviewError("");
    setShow(true);
  }

  // Close Share Modal
  function handleClose() {
    if (sending) return;

    setShow(false);
    setPdfUrl("");
  }

  // Share Invoice by Email
  async function handleEmailShare() {
    if (sending) return;

    const confirmed = window.confirm(
      `Send invoice PDF to ${customerEmail}?`,
    );

    if (confirmed === false) return;

    setSending(true);
    setError("");
    setSuccess("");

    try {
      const result = await shareInvoiceEmail(invoice._id, token);

      if (result.status === false) {
        setError(result.message);
        return;
      }

      setSuccess(result.message);
    } catch (error) {
      setError(
        error.response?.data?.message ?? "Unable to send invoice email",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* Share Button */}
      <button
        type="button"
        className="invoice-share-trigger"
        disabled={disabled}
        onClick={handleOpen}
      >
        <FiShare2 />
        Share Invoice
      </button>

      {/* Share Invoice Modal */}
      <Modal
        show={show}
        onHide={handleClose}
        centered
        className="invoice-share-modal"
        aria-labelledby="invoice-share-title"
      >
        <Modal.Header closeButton>
          <Modal.Title id="invoice-share-title">
            Share Invoice
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {/* Invoice PDF */}
          <div className="invoice-share-document">
            {loading ? (
              <div className="invoice-share-preview-state">
                <FiFileText size={36} />
                <span>Preparing invoice PDF...</span>
              </div>
            ) : previewError ? (
              <div className="invoice-share-preview-state">
                <FiFileText size={36} />
                <span>{previewError}</span>
              </div>
            ) : pdfUrl ? (
              <iframe
                src={pdfUrl}
                title="Invoice PDF Preview"
                className="invoice-share-pdf"
              />
            ) : null}

            <div className="invoice-share-file">
              <FiFileText size={22} />

              <div>
                <strong>{filename}</strong>
                <span>PDF Document</span>
              </div>
            </div>
          </div>

          {/* Share Options */}
          <div className="invoice-share-options">
            {/* WhatsApp */}
            <button
              type="button"
              className="invoice-share-option"
              disabled
            >
              <SiWhatsapp className="invoice-share-whatsapp" />

              <div className="invoice-share-option-info">
                <strong>WhatsApp</strong>
                <span>{customerPhone ? customerPhone : "Mobile number unavailable"}</span>
                <small>WhatsApp integration pending</small>
              </div>

              <FiChevronRight className="invoice-share-arrow" />
            </button>

            {/* Email */}
            <button
              type="button"
              className="invoice-share-option"
              disabled={sending ? true : customerEmail === ""}
              onClick={handleEmailShare}
            >
              <SiGmail className="invoice-share-email" />

              <div className="invoice-share-option-info">
                <strong>{sending ? "Sending Email..." : "Email"}</strong>
                <span>
                  {customerEmail ? customerEmail : "Email address unavailable"}
                </span>
              </div>

              <FiChevronRight className="invoice-share-arrow" />
            </button>
          </div>

          {/* Error Message */}
          {error ? (
            <p className="invoice-share-error" role="alert">
              {error}
            </p>
          ) : null}

          {/* Success Message */}
          {success ? (
            <p className="invoice-share-success" role="status">
              {success}
            </p>
          ) : null}
        </Modal.Body>
      </Modal>
    </>
  );
}

export default InvoiceShare;