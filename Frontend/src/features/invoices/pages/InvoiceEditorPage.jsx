// Imports
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiSave } from "react-icons/fi";
import axios from "axios";
// Components
import InvoiceForm from "../components/InvoiceForm";
import InvoiceClientSelector from "../components/InvoiceClientSelector";
import InvoiceItemForm from "../components/InvoiceItemForm";
import InvoiceTotals from "../components/InvoiceTotals";
import InvoicePreview from "../components/InvoicePreview";
// API Services
import {
  getInvoiceOptions,
  getInvoicePreferences,
  getInvoice,
  createInvoice,
  updateInvoice,
} from "../services/invoiceApi";
import { getAllClients } from "../../clients/services/clientApi";
import { getAllItems } from "../../items/services/itemApi";
// Utilities
import {
  calculateInvoicePreview,
  prepareInvoiceItems,
  fromMinorUnits,
} from "../utils/invoiceCalculation";
// Styles
import "../styles/InvoiceEditorPage.css";
// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY;
// Get Current Local Date
function getCurrentDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
// Format Invoice Date
function formatDate(value) {
  return value ? String(value).slice(0, 10) : "";
}
// Get Document Layout
function getDocumentLayout(paperSize) {
  return ["58mm", "80mm"].includes(paperSize) ? "long" : "a4";
}
// Default Client Information
const emptyClient = {
  clientId: null,
  name: "",
  phone: "",
  email: "",
  address: "",
  state: "",
  taxNumber: "",
  isWalkIn: false,
};
// Prepare New Invoice
function getInitialInvoice(preferences, business) {
  const paperSize = preferences.invoicePaperSize ?? "A4";
  const documentLabel =
    business.documentLabel === "Custom"
      ? business.customLabel
      : business.documentLabel;
  return {
    invoiceNumber: "",
    invoiceDate: getCurrentDate(),
    dueDate: "",
    businessType: preferences.businessType,
    documentLabel: documentLabel ?? "Invoice",
    template: preferences.invoiceTemplate,
    documentLayout: getDocumentLayout(paperSize),
    paperSize,
    currency: preferences.defaultCurrency,
    language: preferences.invoiceLanguage,
    taxMode: preferences.defaultTaxMode,
    taxPricing: preferences.defaultTaxPricing,
    placeOfSupply: "",
    clientInfo: { ...emptyClient },
    items: [],
    additionalFields: {},
    notes: "",
    termsAndConditions: "",
  };
}
// Prepare Saved Invoice for Editing
function getEditableInvoice(result) {
  const paperSize = result.paperSize ?? "A4";
  return {
    ...result,
    invoiceDate: formatDate(result.invoiceDate),
    dueDate: formatDate(result.dueDate),
    documentLayout: result.documentLayout ?? getDocumentLayout(paperSize),
    paperSize,
    clientInfo: result.clientInfo ?? { ...emptyClient },
    additionalFields: result.additionalFields ?? {},
    // Convert Stored Amounts into Form Values
    items: (result.items ?? []).map((item) => ({
      localId: crypto.randomUUID(),
      itemId: item.itemId ?? null,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      rate: fromMinorUnits(item.rate, result.currency),
      discountRate: item.discountRate / 100,
      taxRate: item.taxRate / 100,
      hsnSacCode: item.hsnSacCode ?? "",
      additionalFields: item.additionalFields ?? {},
    })),
  };
}
// Return Successful API Response Data
function getResponseData(response) {
  if (!response.status) {
    throw new Error(response.message);
  }
  return response.data;
}
// Return Client or Product Records
function getRecords(response, field) {
  const data = getResponseData(response.data);
  if (Array.isArray(data)) {
    return data;
  }
  if (Array.isArray(data?.[field])) {
    return data[field];
  }
  throw new Error(`Unable to load ${field}`);
}
// Calculate Live Invoice Preview
function getPreviewData(invoice) {
  const emptyPreview = {
    items: [],
    totals: {},
    error: "",
  };
  if (!invoice) return emptyPreview;
  try {
    const { items, totals } = calculateInvoicePreview(
      invoice.items,
      invoice.taxMode,
      invoice.taxPricing,
      invoice.currency,
    );
    return {
      items: items.map((item) => ({
        ...item,
        lineTotal: item.totalAmount,
      })),
      totals: {
        ...totals,
        discount: totals.discountAmount,
        cgst: totals.cgstAmount,
        sgst: totals.sgstAmount,
        igst: totals.igstAmount,
        total: totals.totalAmount,
      },
      error: "",
    };
  } catch {
    return {
      ...emptyPreview,
      error: "Please enter valid quantities, rates and tax values.",
    };
  }
}
// Invoice Editor Page
function InvoiceEditorPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const token = localStorage.getItem(TOKEN_KEY);
  const isEdit = Boolean(id);
  // Invoice Data States
  const [invoice, setInvoice] = useState(null);
  const [business, setBusiness] = useState(null);
  const [businessTypes, setBusinessTypes] = useState([]);
  const [clients, setClients] = useState([]);
  const [catalogue, setCatalogue] = useState([]);
  // Page States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  // Load Invoice and Business Information
  useEffect(() => {
    let active = true;
    async function loadInvoice() {
      setLoading(true);
      setError("");
      setLoadError("");
      try {
        // Get Account Invoice Preferences
        const preferences = getResponseData(
          await getInvoicePreferences(token),
        );
        if (!active) return;
        if (!preferences.invoiceSetupCompleted) {
          navigate("/invoices/setup", { replace: true });
          return;
        }
        // Fetch Required Data
        const [
          optionsResponse,
          businessResponse,
          clientsResponse,
          itemsResponse,
        ] = await Promise.all([
          getInvoiceOptions(token),
          axios.get(`${API_URL}/details`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          getAllClients(token, 1, 50),
          getAllItems(token, 1, 50),
        ]);
        if (!active) return;
        const options = getResponseData(optionsResponse);
        const businessDetails = getResponseData(businessResponse.data);
        setBusinessTypes(options.businessTypes);
        setClients(getRecords(clientsResponse, "clients"));
        setCatalogue(getRecords(itemsResponse, "items"));
        // Prepare New Invoice
        if (!isEdit) {
          setInvoice(getInitialInvoice(preferences, businessDetails));
          setBusiness(businessDetails);
          return;
        }
        // Get Existing Invoice
        const result = getResponseData(await getInvoice(id, token));
        if (!active) return;
        if (result.status !== "draft") {
          navigate(`/invoices/${id}`, { replace: true });
          return;
        }
        if (!result.businessInfo) {
          throw new Error("Saved business information is unavailable");
        }
        // Restore Saved Invoice
        setInvoice(getEditableInvoice(result));
        setBusiness({
          ...result.businessInfo,
          ...result.paymentInfo,
          signature: result.signature,
          documentLabel: result.documentLabel,
        });
      } catch (error) {
        if (!active) return;
        setLoadError(
          error.response?.data?.message ??
          error.message ??
          "Unable to load invoice information",
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInvoice();
    return () => {
      active = false;
    };
  }, [id, isEdit, token, navigate]);
  // Selected Business Category
  const businessConfig = businessTypes.find(
    (item) => item.key === invoice?.businessType,
  );
  // Filter Products by Original Invoice Currency
  const availableCatalogue = useMemo(
    () =>
      catalogue.filter(
        (item) =>
          item.currency &&
          item.currency === invoice?.currency &&
          !item.requiresCurrencyReview,
      ),
    [catalogue, invoice?.currency],
  );
  const unavailableItems =
    catalogue.length - availableCatalogue.length;
  // Calculate Invoice Preview
  const preview = useMemo(() => getPreviewData(invoice), [invoice]);
  // Update Invoice Field
  function handleChange(name, value) {
    setInvoice((previous) => ({
      ...previous,
      [name]: value,
    }));
    setError("");
  }
  // Update Business-Specific Fields
  function handleAdditionalField(name, value) {
    setInvoice((previous) => ({
      ...previous,
      additionalFields: {
        ...previous.additionalFields,
        [name]: value,
      },
    }));
  }
  // Save or Update Invoice
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (saving || preview.error) return;
    // Validate Item Descriptions
    const invalidItem = invoice.items.some(
      (item) => !item.description.trim(),
    );
    if (invalidItem) {
      setError("Please enter a description for each item.");
      return;
    }
    setSaving(true);
    try {
      // Prepare Invoice Request
      const data = {
        invoiceDate: invoice.invoiceDate,
        dueDate: invoice.dueDate,
        expectedCurrency: invoice.currency,
        invoiceDate: invoice.invoiceDate,
        dueDate: invoice.dueDate,
        documentLayout: invoice.documentLayout,
        paperSize: invoice.paperSize,
        taxMode: invoice.taxMode,
        taxPricing: invoice.taxPricing,
        placeOfSupply: invoice.placeOfSupply,
        clientInfo: invoice.clientInfo,
        items: prepareInvoiceItems(invoice.items, invoice.currency),
        additionalFields: invoice.additionalFields,
        notes: invoice.notes,
        termsAndConditions: invoice.termsAndConditions,
      };
      // Create or Update Invoice
      const response = isEdit
        ? await updateInvoice(id, data, token)
        : await createInvoice(data, token);
      const result = getResponseData(response);
      navigate(`/invoices/${result._id}`, { replace: true });
    } catch (error) {
      setError(
        error.response?.data?.message ??
        error.message ??
        "Unable to save invoice",
      );
    } finally {
      setSaving(false);
    }
  }
  // Loading State
  if (loading) {
    return (
      <>
        <main className="invoice-editor-page">
          <div className="invoice-editor-state">
            <div className="invoice-editor-spinner" />
            <p>Loading invoice information...</p>
          </div>
        </main>
      </>
    );
  }
  // Error State
  if (loadError) {
    return (
      <>
        <main className="invoice-editor-page">
          <div className="invoice-editor-state">
            <p role="alert">{loadError}</p>
            <button
              type="button"
              className="invoice-editor-primary-btn"
              onClick={() => navigate("/invoices")}
            >
              Back to Invoices
            </button>
          </div>
        </main>
      </>
    );
  }
  if (!invoice || !business) return null;
  // Page Display Values
  const pageTitle = isEdit ? "Edit Invoice" : "Create Invoice";
  const saveLabel = isEdit ? "Update Invoice" : "Save Invoice";
  const formError = preview.error || error;
  const invoiceFields = businessConfig?.invoiceFields ?? [];
  // Frontend UI
  return (
    <>
      <main className="invoice-editor-page">
        <div className="invoice-editor-container">
          {/* Page Header */}
          <header className="invoice-editor-header">
            <div className="invoice-editor-heading">
              <button
                type="button"
                className="invoice-editor-back-btn"
                aria-label="Back to invoices"
                onClick={() => navigate("/invoices")}
                disabled={saving}
              >
                <FiArrowLeft size={21} aria-hidden="true" />
              </button>
              <h1>{pageTitle}</h1>
            </div>
          </header>
          <div className="invoice-editor-layout">
            {/* Invoice Form */}
            <form
              id="invoice-editor-form"
              className="invoice-editor-form"
              onSubmit={handleSubmit}
            >
              {/* Invoice Configuration */}
              <InvoiceForm
                invoice={invoice}
                onChange={handleChange}
              />
              {/* Client Selection */}
              <InvoiceClientSelector
                clients={clients}
                clientInfo={invoice.clientInfo}
                allowWalkIn={businessConfig?.allowWalkIn ?? false}
                onChange={(value) => handleChange("clientInfo", value)}
              />
              {/* Catalogue Currency Notice */}
              {unavailableItems > 0 && (
                <div
                  className="invoice-editor-currency-notice"
                  role="status"
                >
                  Only products with confirmed {invoice.currency} prices
                  are available for this invoice. Products with different
                  or unconfirmed currencies are excluded.
                </div>
              )}
              {/* Product Selection */}
              <InvoiceItemForm
                items={invoice.items}
                catalogue={availableCatalogue}
                itemFields={businessConfig?.itemFields ?? []}
                defaultUnit={businessConfig?.defaultUnit ?? "pcs"}
                currency={invoice.currency}
                taxMode={invoice.taxMode}
                taxPricing={invoice.taxPricing}
                onChange={(value) => handleChange("items", value)}
              />
              {/* Business-Specific Fields */}
              {invoiceFields.length > 0 && (
                <section className="invoice-editor-extra-fields">
                  <h2>Additional Information</h2>
                  <div className="invoice-editor-field-grid">
                    {invoiceFields.map((field) => {
                      const key =
                        typeof field === "string"
                          ? field
                          : field.name ?? field.key;
                      if (!key) return null;
                      const label = field.label ?? key;
                      return (
                        <label
                          key={key}
                          className="invoice-editor-field"
                        >
                          <span>{label}</span>
                          <input
                            type="text"
                            maxLength={500}
                            value={invoice.additionalFields[key] ?? ""}
                            onChange={(event) =>
                              handleAdditionalField(
                                key,
                                event.target.value,
                              )
                            }
                          />
                        </label>
                      );
                    })}
                  </div>
                </section>
              )}
              {/* Invoice Totals */}
              {!preview.error && (
                <InvoiceTotals
                  totals={preview.totals}
                  currency={invoice.currency}
                  taxMode={invoice.taxMode}
                  taxPricing={invoice.taxPricing}
                />
              )}
              {/* Validation Error */}
              {formError && (
                <div className="invoice-editor-error" role="alert">
                  {formError}
                </div>
              )}
              {/* Save Invoice */}
              <button
                type="submit"
                className="invoice-editor-save-btn"
                disabled={saving || Boolean(preview.error)}
              >
                <FiSave size={18} aria-hidden="true" />
                {saving ? "Saving..." : saveLabel}
              </button>
            </form>
            {/* Desktop Live Preview */}
            <div className="invoice-editor-preview">
              <InvoicePreview
                invoice={invoice}
                business={business}
                items={preview.items}
                totals={preview.totals}
                error={preview.error}
              />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
export default InvoiceEditorPage;