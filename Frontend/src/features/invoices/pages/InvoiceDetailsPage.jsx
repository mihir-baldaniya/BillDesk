// Imports
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiEdit2, FiCheckCircle, FiTrash2 } from "react-icons/fi";
// Global Confirmation
import { useConfirm } from "../../../app/providers/ConfirmProvider";
import MessageModal from "../../../shared/components/MessageModal";
// Invoice Components
import InvoiceTotals from "../components/InvoiceTotals";
import InvoicePreview from "../components/InvoicePreview";
import InvoicePrint from "../components/InvoicePrint";
import InvoiceDownload from "../components/InvoiceDownload";
import InvoiceShare from "../components/InvoiceShare";
import InvoicePaymentForm from "../components/InvoicePaymentForm";
import InvoicePaymentHistory from "../components/InvoicePaymentHistory";
// API Services
import {
  getInvoice,
  updateInvoiceStatus,
  deleteInvoice,
  getInvoicePayments,
} from "../services/invoiceApi";
// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";
// Styles
import "../styles/InvoiceDetailsPage.css";
// Environment Variables
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY;
// Tax Mode Labels
const taxModes = {
  none: "Non-GST",
  "cgst-sgst": "CGST + SGST",
  igst: "IGST",
};
// Document Layout Labels
const documentLayouts = {
  full: "Full",
  a4: "A4",
  mobile: "Mobile",
  long: "Long",
};
// Format Invoice Date
function formatDate(date) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
// Format Invoice Amount
function formatAmount(amount, currency) {
  if (!Number.isSafeInteger(amount)) return "—";
  return formatCurrency(amount, currency);
}
function InvoiceDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const confirm = useConfirm();
  const token = localStorage.getItem(TOKEN_KEY);
  // Invoice States
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  // Payment States
  const [paymentData, setPaymentData] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  // Invoice Permissions
  const invoiceStatus = invoice?.status;
  const loadedInvoiceId = invoice?._id;
  const canShare = ["issued", "sent"].includes(invoiceStatus);
  const canViewPayments = ["issued", "sent", "cancelled"].includes(
    invoiceStatus,
  );
  // Load Saved Invoice
  useEffect(() => {
    let active = true;
    async function loadInvoice() {
      setLoading(true);
      setError("");
      setSuccess("");
      setInvoice(null);
      try {
        const result = await getInvoice(id, token);
        if (!active) return;
        if (!result.status) {
          setError(result.message || "Unable to load invoice");
          return;
        }
        setInvoice(result.data);
      } catch (error) {
        if (!active) return;
        setError(
          error.response?.data?.message || "Unable to load invoice",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadInvoice();
    return () => {
      active = false;
    };
  }, [id, token]);
  // Load Invoice Payments
  useEffect(() => {
    setPaymentData(null);
    setPaymentError("");
    setPaymentLoading(false);
    if (loadedInvoiceId !== id || !canViewPayments) return;
    let active = true;
    async function loadPayments() {
      setPaymentLoading(true);
      try {
        const result = await getInvoicePayments(id, token);
        if (!active) return;
        if (!result.status) {
          setPaymentError(
            result.message || "Unable to load payments",
          );
          return;
        }
        setPaymentData(result.data);
      } catch (error) {
        if (!active) return;
        setPaymentError(
          error.response?.data?.message ||
            "Unable to load payments",
        );
      } finally {
        if (active) {
          setPaymentLoading(false);
        }
      }
    }
    loadPayments();
    return () => {
      active = false;
    };
  }, [id, token, loadedInvoiceId, canViewPayments]);
  // Issue Draft Invoice
  async function handleIssueInvoice() {
    if (processing || invoice?.status !== "draft") return;
    setProcessing(true);
    setError("");
    setSuccess("");
    let issued = false;
    try {
      const confirmed = await confirm({
        type: "warning",
        title: "Issue invoice?",
        message:
          "Are you sure you want to issue this invoice? You will not be able to edit it after issuing.",
        confirmText: "Yes, issue",
        cancelText: "Cancel",
      });
      if (!confirmed) return;
      const result = await updateInvoiceStatus(
        id,
        { status: "issued" },
        token,
      );
      if (!result.status) {
        setError(
          result.message || "Unable to issue invoice",
        );
        return;
      }
      issued = true;
      setInvoice((previous) => ({
        ...previous,
        status: "issued",
      }));
      // Refresh Saved Invoice
      const updatedInvoice = await getInvoice(id, token);
      if (!updatedInvoice.status) {
        setError(
          "Invoice issued. Please refresh to load updated details.",
        );
        return;
      }
      setInvoice(updatedInvoice.data);
      setSuccess(
        result.message || "Invoice issued successfully",
      );
    } catch (error) {
      setError(
        issued
          ? "Invoice issued. Please refresh to load updated details."
          : error.response?.data?.message ||
            "Unable to complete request. Please refresh.",
      );
    } finally {
      setProcessing(false);
    }
  }
  // Delete Draft Invoice
  async function handleDelete() {
    if (processing || invoice?.status !== "draft") return;
    setProcessing(true);
    setError("");
    setSuccess("");
    try {
      const confirmed = await confirm({
        type: "delete",
        title: "Delete draft invoice?",
        message:
          "Are you sure you want to delete this draft invoice? This action cannot be undone.",
        confirmText: "Yes, delete",
        cancelText: "Cancel",
      });
      if (!confirmed) return;
      const result = await deleteInvoice(id, token);
      if (!result.status) {
        setError(
          result.message || "Unable to delete invoice",
        );
        return;
      }
      navigate("/invoices", { replace: true });
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to delete invoice",
      );
    } finally {
      setProcessing(false);
    }
  }
  // Loading State
  if (loading) {
    return (
      <>
        <div className="invoice-details-state">
          <span className="invoice-details-spinner" />
          <p>Loading invoice...</p>
        </div>
      </>
    );
  }
  // Invoice Not Found
  if (!invoice) {
    return (
      <>
        <div className="invoice-details-state">
          <p role="alert">{error || "Invoice not found"}</p>
          <button
            type="button"
            className="invoice-details-back-btn"
            onClick={() => navigate("/invoices")}
          >
            <FiArrowLeft aria-hidden="true" />
            Back to Invoices
          </button>
        </div>
      </>
    );
  }
  // Invoice Information
  const currency = invoice.currency ?? "INR";
  const client = invoice.clientInfo ?? {};
  const items = invoice.items ?? [];
  const savedTotals = invoice.totals ?? {};
  const customerName = client.isWalkIn
    ? "Walk-in Customer"
    : client.name ?? "—";
  // Invoice Totals
  const totals = {
    ...savedTotals,
    discount: savedTotals.discountAmount,
    cgst: savedTotals.cgstAmount,
    sgst: savedTotals.sgstAmount,
    igst: savedTotals.igstAmount,
    total: savedTotals.totalAmount,
  };
  // Business Snapshot
  const businessSnapshot =
    invoice.businessInfo ?? invoice.businessSnapshot;
  const business = {
    ...businessSnapshot,
    ...invoice.paymentInfo,
    signature: invoice.signature,
    documentLabel: invoice.documentLabel,
  };
  // Invoice Template Items
  const templateItems = items.map((item) => ({
    ...item,
    lineTotal: item.totalAmount,
  }));
  // Document Layout
  const fallbackLayout = ["58mm", "80mm"].includes(invoice.paperSize)
    ? "long"
    : "a4";
  const documentLayout = invoice.documentLayout ?? fallbackLayout;
  const savedInvoice = {
    ...invoice,
    businessInfo: businessSnapshot,
    documentLayout,
  };
  // Invoice Details
  const invoiceInformation = [
    { label: "Invoice Number", value: invoice.invoiceNumber },
    { label: "Invoice Date", value: formatDate(invoice.invoiceDate) },
    { label: "Due Date", value: formatDate(invoice.dueDate) },
    { label: "Currency", value: currency },
    { label: "Language", value: invoice.language },
    { label: "Template", value: invoice.template },
    { label: "Layout", value: documentLayouts[documentLayout] },
    { label: "Paper Size", value: invoice.paperSize },
    { label: "Tax Mode", value: taxModes[invoice.taxMode] },
    { label: "Tax Pricing", value: invoice.taxPricing },
  ];
  // Customer Details
  const customerInformation = [
    { label: "Name", value: customerName },
    { label: "Phone", value: client.phone },
    { label: "Email", value: client.email },
    { label: "Address", value: client.address },
    { label: "State", value: client.state },
    { label: "GSTIN / Tax No.", value: client.taxNumber },
  ];
  // Frontend UI
  return (
    <>
      <main className="invoice-details-page">
        {/* Page Header */}
        <header className="invoice-details-header">
          <div className="invoice-details-heading">
            <button
              type="button"
              className="invoice-details-back-btn"
              aria-label="Back to invoices"
              disabled={processing}
              onClick={() => navigate("/invoices")}
            >
              <FiArrowLeft aria-hidden="true" />
            </button>
            <h1>{invoice.invoiceNumber}</h1>
          </div>
          <span className={`invoice-details-status ${invoice.status}`}>
            {invoice.status}
          </span>
        </header>
        {/* Main Layout */}
        <div className="invoice-details-layout">
          <div className="invoice-details-content">
            {/* Invoice Amount */}
            <section className="invoice-details-amount-card">
              <span>Total Invoice Amount</span>
              <h2>{formatAmount(totals.total, currency)}</h2>
              <p>{customerName}</p>
              <div className="invoice-details-amount-dates">
                <span>
                  Issued:{" "}
                  {invoice.status === "draft"
                    ? "Not issued"
                    : formatDate(invoice.issuedAt)}
                </span>
                <span>Due: {formatDate(invoice.dueDate)}</span>
              </div>
            </section>
            {/* Invoice Actions */}
            <div className="invoice-details-actions">
              {businessSnapshot && (
                <>
                  <InvoicePrint invoice={savedInvoice} />
                  <InvoiceDownload
                    invoice={savedInvoice}
                    token={token}
                    disabled={processing}
                    onError={setError}
                  />
                  {canShare && (
                    <InvoiceShare
                      key={invoice._id}
                      invoice={savedInvoice}
                      token={token}
                      disabled={processing}
                    />
                  )}
                </>
              )}
              {/* Draft Actions */}
              {invoice.status === "draft" && (
                <>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => navigate(`/invoices/${id}/edit`)}
                  >
                    <FiEdit2 aria-hidden="true" />
                    Edit Draft
                  </button>
                  <button
                    type="button"
                    className="issue"
                    disabled={processing}
                    onClick={handleIssueInvoice}
                  >
                    <FiCheckCircle aria-hidden="true" />
                    Issue Invoice
                  </button>
                  <button
                    type="button"
                    className="delete"
                    disabled={processing}
                    onClick={handleDelete}
                  >
                    <FiTrash2 aria-hidden="true" />
                    Delete Draft
                  </button>
                </>
              )}
            </div>
            {/* Invoice Details */}
            <section className="invoice-details-card">
              <h3>Invoice Details</h3>
              <dl className="invoice-details-list">
                {invoiceInformation.map((field) => (
                  <div key={field.label}>
                    <dt>{field.label}</dt>
                    <dd>{field.value || "—"}</dd>
                  </div>
                ))}
              </dl>
            </section>
            {/* Customer Information */}
            <section className="invoice-details-card">
              <h3>Bill To</h3>
              <dl className="invoice-details-list">
                {customerInformation
                  .filter((field) => field.value)
                  .map((field) => (
                    <div key={field.label}>
                      <dt>{field.label}</dt>
                      <dd>{field.value}</dd>
                    </div>
                  ))}
              </dl>
            </section>
            {/* Additional Information */}
            {Object.keys(invoice.additionalFields ?? {}).length > 0 && (
              <section className="invoice-details-card">
                <h3>Additional Information</h3>
                <dl className="invoice-details-list">
                  {Object.entries(invoice.additionalFields).map(
                    ([key, value]) => (
                      <div key={key}>
                        <dt className="invoice-details-field-label">
                          {key.replace(/([A-Z])/g, " $1")}
                        </dt>
                        <dd>{value}</dd>
                      </div>
                    ),
                  )}
                </dl>
              </section>
            )}
            {/* Items and Services */}
            <section className="invoice-details-card">
              <h3>Items & Services</h3>
              {items.length === 0 ? (
                <p className="invoice-details-empty">
                  No items added
                </p>
              ) : (
                <div className="invoice-details-items">
                  {items.map((item, index) => (
                    <div
                      key={item._id ?? index}
                      className="invoice-details-item"
                    >
                      <div className="invoice-details-item-info">
                        <h4>{item.description}</h4>
                        <p>
                          {item.quantity} {item.unit}
                          {" × "}
                          {formatAmount(item.rate, currency)}
                        </p>
                        {item.discountRate > 0 && (
                          <small>
                            Discount: {item.discountRate / 100}%
                          </small>
                        )}
                        {item.taxRate > 0 && (
                          <small>
                            Tax: {item.taxRate / 100}%
                          </small>
                        )}
                        {item.hsnSacCode && (
                          <small>HSN/SAC: {item.hsnSacCode}</small>
                        )}
                        {Object.entries(item.additionalFields ?? {}).map(
                          ([key, value]) => (
                            <small key={key}>
                              {key.replace(/([A-Z])/g, " $1")}: {value}
                            </small>
                          ),
                        )}
                      </div>
                      <strong>
                        {formatAmount(item.totalAmount, currency)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
            {/* Invoice Totals */}
            <InvoiceTotals
              totals={totals}
              currency={currency}
              taxMode={invoice.taxMode}
              taxPricing={invoice.taxPricing}
            />
            {/* Payment Management */}
            {canViewPayments && (
              <div className="invoice-details-payments">
                {paymentLoading && <p>Loading payments...</p>}
                {paymentError && (
                  <p
                    className="invoice-details-payment-error"
                    role="alert"
                  >
                    {paymentError}
                  </p>
                )}
                {paymentData && (
                  <>
                    {canShare && (
                      <InvoicePaymentForm
                        key={`payment-form-${id}`}
                        invoiceId={id}
                        paymentData={paymentData}
                        token={token}
                        onPaymentRecorded={setPaymentData}
                      />
                    )}
                    <InvoicePaymentHistory
                      key={`payment-history-${id}`}
                      invoiceId={id}
                      paymentData={paymentData}
                      token={token}
                      onPaymentRecorded={setPaymentData}
                    />
                  </>
                )}
              </div>
            )}
            {/* Invoice Notes */}
            {invoice.notes && (
              <section className="invoice-details-card">
                <h3>Notes</h3>
                <p className="invoice-details-note">
                  {invoice.notes}
                </p>
              </section>
            )}
            {/* Terms and Conditions */}
            {invoice.termsAndConditions && (
              <section className="invoice-details-card">
                <h3>Terms and Conditions</h3>
                <p className="invoice-details-note">
                  {invoice.termsAndConditions}
                </p>
              </section>
            )}
          </div>
          {/* Invoice Preview */}
          <aside className="invoice-details-document">
            {businessSnapshot ? (
              <InvoicePreview
                invoice={savedInvoice}
                business={business}
                items={templateItems}
                totals={totals}
                desktopOnly={false}
              />
            ) : (
              <p className="invoice-details-empty">
                Saved business information is unavailable.
              </p>
            )}
          </aside>
        </div>
      </main>
      {/* Success Message */}
      <MessageModal
        show={Boolean(success)}
        type="success"
        title="Invoice issued successfully"
        message={success}
        confirmText="Done"
        onClose={() => setSuccess("")}
      />
      {/* Error Message */}
      <MessageModal
        show={Boolean(error)}
        type="error"
        title="Invoice details"
        message={error}
        confirmText="Got it"
        onClose={() => setError("")}
      />
    </>
  );
}
export default InvoiceDetailsPage;