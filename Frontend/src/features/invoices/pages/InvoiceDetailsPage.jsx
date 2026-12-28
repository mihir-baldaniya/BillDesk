// Imports
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiEdit2,
  FiCheckCircle,
  FiTrash2,
} from "react-icons/fi";

// Invoice Components
import InvoiceTotals from "../components/InvoiceTotals";

// Invoice Templates
import ClassicTemplate from "../templates/ClassicTemplate";
import ModernTemplate from "../templates/ModernTemplate";
import MinimalTemplate from "../templates/MinimalTemplate";
import CorporateTemplate from "../templates/CorporateTemplate";
import ElegantTemplate from "../templates/ElegantTemplate";

// Invoice APIs
import {
  getInvoice,
  updateInvoiceStatus,
  deleteInvoice,
} from "../services/invoiceApi";

// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

// Styles
import "../styles/InvoiceDetailsPage.css";

// Environment Variables
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY;

// Available Templates
const templates = {
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
  corporate: CorporateTemplate,
  elegant: ElegantTemplate,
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
  if (Number.isSafeInteger(amount) === false) return "—";

  return formatCurrency(amount, currency);
}

// Format Tax Mode
function getTaxMode(mode) {
  const modes = {
    none: "Non-GST",
    "cgst-sgst": "CGST + SGST",
    igst: "IGST",
  };

  return modes[mode] ?? "—";
}

// Prepare Saved Invoice Totals
function prepareTotals(totals) {
  return {
    subtotal: totals.subtotal,
    discount: totals.discountAmount,
    taxableAmount: totals.taxableAmount,
    cgst: totals.cgstAmount,
    sgst: totals.sgstAmount,
    igst: totals.igstAmount,
    totalTax: totals.totalTax,
    total: totals.totalAmount,
  };
}

function InvoiceDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const token = localStorage.getItem(TOKEN_KEY);

  // Page States
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  // Get Saved Invoice
  useEffect(() => {
    let active = true;

    async function loadInvoice() {
      setLoading(true);
      setError("");
      setInvoice(null);

      try {
        const result = await getInvoice(id, token);

        if (active === false) return;

        if (result.status === false) {
          setError(result.message);
          return;
        }

        setInvoice(result.data);
      } catch (error) {
        if (active === false) return;

        setError(
          error.response?.data?.message ??
            "Unable to load invoice",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInvoice();

    return () => {
      active = false;
    };
  }, [id, token]);

  // Issue Draft Invoice
  async function handleIssueInvoice() {
    if (processing) return;

    const confirmed = window.confirm(
      "Issue this invoice? Once issued, it can no longer be edited as a draft.",
    );

    if (confirmed === false) return;

    setProcessing(true);
    setError("");

    try {
      const result = await updateInvoiceStatus(
        id,
        { status: "issued" },
        token,
      );

      if (result.status === false) {
        setError(result.message);
        return;
      }

      setInvoice((previous) => ({
        ...previous,
        status: "issued",
      }));
    } catch (error) {
      setError(
        error.response?.data?.message ??
          "Unable to issue invoice",
      );
    } finally {
      setProcessing(false);
    }
  }

  // Delete Draft Invoice
  async function handleDelete() {
    if (processing) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this draft invoice?",
    );

    if (confirmed === false) return;

    setProcessing(true);
    setError("");

    try {
      const result = await deleteInvoice(id, token);

      if (result.status === false) {
        setError(result.message);
        return;
      }

      navigate("/invoices", { replace: true });
    } catch (error) {
      setError(
        error.response?.data?.message ??
          "Unable to delete invoice",
      );
    } finally {
      setProcessing(false);
    }
  }

  // Loading State
  if (loading) {
    return (
      <div className="invoice-details-state">
        <span className="invoice-details-spinner" />
        <p>Loading invoice...</p>
      </div>
    );
  }

  // Invoice Not Available
  if (!invoice) {
    return (
      <div className="invoice-details-state">
        <p role="alert">{error ? error : "Invoice not found"}</p>

        <button
          type="button"
          className="invoice-details-back-btn"
          onClick={() => navigate("/invoices")}
        >
          <FiArrowLeft />
          Back to Invoices
        </button>
      </div>
    );
  }

  // Saved Invoice Information
  const currency = invoice.currency ?? "INR";
  const client = invoice.clientInfo ?? {};
  const items = invoice.items ?? [];
  const totals = prepareTotals(invoice.totals ?? {});

  // Saved Business Snapshot
  const businessSnapshot =
    invoice.businessInfo ?? invoice.businessSnapshot;

  const business = {
    ...businessSnapshot,
    ...invoice.paymentInfo,
  };

  // Prepare Items for Selected Template
  const templateItems = items.map((item) => ({
    ...item,
    lineTotal: item.totalAmount,
  }));

  const Template = templates[invoice.template] ?? ClassicTemplate;

  // Invoice Details
  const invoiceInformation = [
    { label: "Invoice Number", value: invoice.invoiceNumber },
    { label: "Invoice Date", value: formatDate(invoice.invoiceDate) },
    { label: "Due Date", value: formatDate(invoice.dueDate) },
    { label: "Currency", value: currency },
    { label: "Language", value: invoice.language },
    { label: "Template", value: invoice.template },
    { label: "Paper Size", value: invoice.paperSize },
    { label: "Tax Mode", value: getTaxMode(invoice.taxMode) },
    { label: "Tax Pricing", value: invoice.taxPricing },
  ];

  // Customer Details
  const customerInformation = [
    {
      label: "Name",
      value: client.isWalkIn ? "Walk-in Customer" : client.name,
    },
    { label: "Phone", value: client.phone },
    { label: "Email", value: client.email },
    { label: "Address", value: client.address },
    { label: "State", value: client.state },
    { label: "GSTIN / Tax No.", value: client.taxNumber },
  ];

  return (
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
            <FiArrowLeft />
          </button>

          <h1>{invoice.invoiceNumber}</h1>
        </div>

        <span className={`invoice-details-status ${invoice.status}`}>
          {invoice.status}
        </span>
      </header>

      {/* Main Layout */}
      <div className="invoice-details-layout">
        {/* Invoice Information */}
        <div className="invoice-details-content">
          {/* Invoice Amount */}
          <section className="invoice-details-amount-card">
            <span>Total Invoice Amount</span>

            <h2>{formatAmount(totals.total, currency)}</h2>

            <p>
              {client.isWalkIn
                ? "Walk-in Customer"
                : client.name ?? "—"}
            </p>

            <div className="invoice-details-amount-dates">
              <span>
                Issued: {invoice.status === "draft"
                  ? "Not issued"
                  : formatDate(invoice.invoiceDate)}
              </span>

              <span>
                Due: {formatDate(invoice.dueDate)}
              </span>
            </div>
          </section>

          {/* Draft Actions */}
          {invoice.status === "draft" ? (
            <div className="invoice-details-actions">
              <button
                type="button"
                disabled={processing}
                onClick={() => navigate(`/invoices/${id}/edit`)}
              >
                <FiEdit2 />
                Edit Draft
              </button>

              <button
                type="button"
                className="issue"
                disabled={processing}
                onClick={handleIssueInvoice}
              >
                <FiCheckCircle />
                Issue Invoice
              </button>

              <button
                type="button"
                className="delete"
                disabled={processing}
                onClick={handleDelete}
              >
                <FiTrash2 />
                Delete Draft
              </button>
            </div>
          ) : null}

          {/* Error Message */}
          {error ? (
            <p className="invoice-details-error" role="alert">
              {error}
            </p>
          ) : null}

          {/* Invoice Details */}
          <section className="invoice-details-card">
            <h3>Invoice Details</h3>

            <dl className="invoice-details-list">
              {invoiceInformation.map((field) => (
                <div key={field.label}>
                  <dt>{field.label}</dt>
                  <dd>{field.value ? field.value : "—"}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Customer Details */}
          <section className="invoice-details-card">
            <h3>Bill To</h3>

            <dl className="invoice-details-list">
              {customerInformation.map((field) =>
                field.value ? (
                  <div key={field.label}>
                    <dt>{field.label}</dt>
                    <dd>{field.value}</dd>
                  </div>
                ) : null,
              )}
            </dl>
          </section>

          {/* Business-Specific Invoice Fields */}
          {Object.keys(invoice.additionalFields ?? {}).length > 0 ? (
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
          ) : null}

          {/* Invoice Items */}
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
                    className="invoice-details-item"
                    key={item._id ?? index}
                  >
                    <div className="invoice-details-item-info">
                      <h4>{item.description}</h4>

                      <p>
                        {item.quantity} {item.unit}
                        {" × "}
                        {formatAmount(item.rate, currency)}
                      </p>

                      {item.discountRate > 0 ? (
                        <small>
                          Discount: {item.discountRate / 100}%
                        </small>
                      ) : null}

                      {item.taxRate > 0 ? (
                        <small>
                          Tax: {item.taxRate / 100}%
                        </small>
                      ) : null}

                      {item.hsnSacCode ? (
                        <small>HSN/SAC: {item.hsnSacCode}</small>
                      ) : null}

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

          {/* Notes */}
          {invoice.notes ? (
            <section className="invoice-details-card">
              <h3>Notes</h3>
              <p className="invoice-details-note">{invoice.notes}</p>
            </section>
          ) : null}

          {/* Terms and Conditions */}
          {invoice.termsAndConditions ? (
            <section className="invoice-details-card">
              <h3>Terms and Conditions</h3>

              <p className="invoice-details-note">
                {invoice.termsAndConditions}
              </p>
            </section>
          ) : null}
        </div>

        {/* Saved Invoice Document */}
        <aside className="invoice-details-document">
          <header>
            <h3>Invoice Document</h3>
            <span>{invoice.paperSize}</span>
          </header>

          <div className="invoice-details-paper">
            {businessSnapshot ? (
              <Template
                invoice={invoice}
                business={business}
                items={templateItems}
                totals={totals}
              />
            ) : (
              <p className="invoice-details-empty">
                Saved business information is unavailable.
              </p>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

export default InvoiceDetailsPage;