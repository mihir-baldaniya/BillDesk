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

// Calculation Utilities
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

// Format Saved Invoice Date
function formatDate(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

// Return Empty Client Information
function getEmptyClient() {
  return {
    clientId: null,
    name: "",
    phone: "",
    email: "",
    address: "",
    state: "",
    taxNumber: "",
    isWalkIn: false,
  };
}

// Prepare New Invoice Using Account Preferences
function getInitialInvoice(preferences, business) {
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
    paperSize: preferences.invoicePaperSize,
    currency: preferences.defaultCurrency,
    language: preferences.invoiceLanguage,
    taxMode: preferences.defaultTaxMode,
    taxPricing: preferences.defaultTaxPricing,
    placeOfSupply: "",
    clientInfo: getEmptyClient(),
    items: [],
    additionalFields: {},
    notes: "",
    termsAndConditions: "",
  };
}

// Prepare Previously Saved Invoice
function getEditableInvoice(result) {
  return {
    ...result,
    invoiceDate: formatDate(result.invoiceDate),
    dueDate: formatDate(result.dueDate),
    clientInfo: result.clientInfo ?? getEmptyClient(),
    additionalFields: result.additionalFields ?? {},

    // Convert Stored Monetary Values for Form Inputs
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

// Get Successful Invoice API Data
function getResponseData(response) {
  if (!response.status) {
    throw new Error(response.message);
  }

  return response.data;
}

// Get Records from Client or Item API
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

// Prepare Calculated Preview Data
function getPreviewData(invoice) {
  if (!invoice) {
    return {
      items: [],
      totals: {},
      error: "",
    };
  }

  try {
    const result = calculateInvoicePreview(
      invoice.items,
      invoice.taxMode,
      invoice.taxPricing,
      invoice.currency,
    );

    // Support Existing Invoice Templates
    const items = result.items.map((item) => ({
      ...item,
      lineTotal: item.totalAmount,
    }));

    const totals = {
      ...result.totals,
      discount: result.totals.discountAmount,
      cgst: result.totals.cgstAmount,
      sgst: result.totals.sgstAmount,
      igst: result.totals.igstAmount,
      total: result.totals.totalAmount,
    };

    return {
      items,
      totals,
      error: "",
    };
  } catch {
    return {
      items: [],
      totals: {},
      error: "Please enter valid item quantities, rates and tax values.",
    };
  }
}

// Invoice Editor Page
function InvoiceEditorPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const token = localStorage.getItem(TOKEN_KEY);
  const isEdit = Boolean(id);

  // Invoice Information
  const [invoice, setInvoice] = useState(null);
  const [business, setBusiness] = useState(null);
  const [businessTypes, setBusinessTypes] = useState([]);
  const [clients, setClients] = useState([]);
  const [catalogue, setCatalogue] = useState([]);
  const [accountCurrency, setAccountCurrency] = useState("");

  // Page States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  // Load Invoice Information
  useEffect(() => {
    let active = true;

    async function loadInvoice() {
      setLoading(true);
      setLoadError("");
      setError("");

      try {
        // Get Invoice Preferences
        const preferences = getResponseData(
          await getInvoicePreferences(token),
        );

        if (!active) return;

        if (!preferences.invoiceSetupCompleted) {
          navigate("/invoices/setup", { replace: true });
          return;
        }

        // Load Business, Clients and Products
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
        const businessDetails = getResponseData(
          businessResponse.data,
        );

        setBusinessTypes(options.businessTypes);
        setClients(getRecords(clientsResponse, "clients"));
        setCatalogue(getRecords(itemsResponse, "items"));
        setAccountCurrency(preferences.defaultCurrency);

        // Load Existing Draft Invoice
        if (isEdit) {
          const result = getResponseData(
            await getInvoice(id, token),
          );

          if (!active) return;

          if (result.status !== "draft") {
            navigate(`/invoices/${id}`, { replace: true });
            return;
          }

          if (!result.businessInfo) {
            throw new Error("Saved business information is unavailable");
          }

          setInvoice(getEditableInvoice(result));

          // Use Original Saved Business Information
          setBusiness({
            ...result.businessInfo,
            ...result.paymentInfo,
            signature: result.signature,
            documentLabel: result.documentLabel,
          });
        } else {
          // Prepare New Invoice
          setInvoice(
            getInitialInvoice(preferences, businessDetails),
          );

          setBusiness(businessDetails);
        }
      } catch (error) {
        if (!active) return;

        setLoadError(
          error.response?.data?.message ??
            error.message ??
            "Unable to load invoice information",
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
  }, [id, isEdit, token, navigate]);

  // Selected Business Configuration
  const businessConfig = businessTypes.find(
    (item) => item.key === invoice?.businessType,
  );

  // Reuse Live Calculation Results
  const preview = useMemo(
    () => getPreviewData(invoice),
    [invoice],
  );

  // Update Invoice Field
  function handleChange(name, value) {
    setInvoice((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Update Client Information
  function handleClientChange(clientInfo) {
    handleChange("clientInfo", clientInfo);
  }

  // Update Invoice Items
  function handleItemsChange(items) {
    handleChange("items", items);
  }

  // Update Business-Specific Invoice Fields
  function handleAdditionalField(name, value) {
    setInvoice((previous) => ({
      ...previous,
      additionalFields: {
        ...previous.additionalFields,
        [name]: value,
      },
    }));
  }

  // Save Invoice
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (saving) return;

    // Validate Invoice Calculations
    if (preview.error) {
      setError(preview.error);
      return;
    }

    // Validate Item Descriptions
    for (const item of invoice.items) {
      if (!item.description.trim()) {
        setError("Please enter a description for each item.");
        return;
      }
    }

    setSaving(true);

    try {
      // Prepare Invoice Request
      // Currency, Language and Number Are Managed by Backend
      const data = {
        invoiceDate: invoice.invoiceDate,
        dueDate: invoice.dueDate,
        taxMode: invoice.taxMode,
        taxPricing: invoice.taxPricing,
        placeOfSupply: invoice.placeOfSupply,
        clientInfo: invoice.clientInfo,
        items: prepareInvoiceItems(
          invoice.items,
          invoice.currency,
        ),
        additionalFields: invoice.additionalFields,
        notes: invoice.notes,
        termsAndConditions: invoice.termsAndConditions,
      };

      // Create or Update Invoice
      const response = isEdit
        ? await updateInvoice(id, data, token)
        : await createInvoice(data, token);

      const result = getResponseData(response);

      navigate(`/invoices/${result._id}`, {
        replace: true,
      });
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
      <main className="invoice-editor-page">
        <div className="invoice-editor-state">
          <div className="invoice-editor-spinner" />
          <p>Loading invoice information...</p>
        </div>
      </main>
    );
  }

  // Error State
  if (loadError) {
    return (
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
    );
  }

  if (!invoice) return null;
  if (!business) return null;

  return (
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
            >
              <FiArrowLeft size={21} />
            </button>

            <h1>{isEdit ? "Edit Invoice" : "Create Invoice"}</h1>
          </div>
        </header>

        <div className="invoice-editor-layout">
          {/* Invoice Creation Form */}
          <form
            className="invoice-editor-form"
            onSubmit={handleSubmit}
            id="invoice-editor-form"
          >
            {/* Invoice Information */}
            <InvoiceForm
              invoice={invoice}
              onChange={handleChange}
            />

            {/* Client Selection */}
            <InvoiceClientSelector
              clients={clients}
              clientInfo={invoice.clientInfo}
              allowWalkIn={businessConfig?.allowWalkIn ?? false}
              onChange={handleClientChange}
            />

            {/* Product Selection */}
            <InvoiceItemForm
              items={invoice.items}
              catalogue={
                invoice.currency === accountCurrency
                  ? catalogue
                  : []
              }
              itemFields={businessConfig?.itemFields ?? []}
              defaultUnit={businessConfig?.defaultUnit ?? "pcs"}
              currency={invoice.currency}
              taxMode={invoice.taxMode}
              taxPricing={invoice.taxPricing}
              onChange={handleItemsChange}
            />

            {/* Business-Specific Fields */}
            {businessConfig?.invoiceFields?.length > 0 ? (
              <section className="invoice-editor-extra-fields">
                <h2>Additional Information</h2>

                <div className="invoice-editor-field-grid">
                  {businessConfig.invoiceFields.map((field) => {
                    const key =
                      typeof field === "string"
                        ? field
                        : field.name ?? field.key;

                    if (!key) return null;

                    const label =
                      typeof field === "string"
                        ? field
                        : field.label ?? key;

                    return (
                      <label
                        key={key}
                        className="invoice-editor-field"
                      >
                        <span>{label}</span>

                        <input
                          type="text"
                          value={
                            invoice.additionalFields?.[key] ?? ""
                          }
                          maxLength={500}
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
            ) : null}

            {/* Invoice Totals */}
            <InvoiceTotals
              totals={preview.totals}
              currency={invoice.currency}
              taxMode={invoice.taxMode}
              taxPricing={invoice.taxPricing}
            />

            {/* Save Error */}
            {error ? (
              <div
                className="invoice-editor-error"
                role="alert"
              >
                {error}
              </div>
            ) : null}

            {/* Save Invoice */}
            <button
              type="submit"
              className="invoice-editor-save-btn"
              disabled={saving}
            >
              <FiSave size={18} />

              {saving
                ? "Saving..."
                : isEdit
                  ? "Update Invoice"
                  : "Save Invoice"}
            </button>
          </form>

          {/* Desktop-Only Live Preview */}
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
  );
}

export default InvoiceEditorPage;