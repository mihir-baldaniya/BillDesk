// Imports
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiSave } from "react-icons/fi";
import axios from "axios";

// Invoice Components
import InvoiceForm from "../components/InvoiceForm";
import InvoiceClientSelector from "../components/InvoiceClientSelector";
import InvoiceItemForm from "../components/InvoiceItemForm";
import InvoiceTotals from "../components/InvoiceTotals";
import InvoicePreview from "../components/InvoicePreview";

// Invoice APIs
import {
  getInvoiceOptions,
  getInvoicePreferences,
  getInvoice,
  createInvoice,
  updateInvoice,
} from "../services/invoiceApi";

// Existing APIs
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

// Get Current Local Date
function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Create Initial Invoice
function getInitialInvoice(preferences) {
  return {
    invoiceNumber: "",
    invoiceDate: getToday(),
    dueDate: "",
    template: preferences.invoiceTemplate ?? "classic",
    paperSize: preferences.invoicePaperSize ?? "A4",
    currency: preferences.defaultCurrency ?? "INR",
    language: preferences.invoiceLanguage ?? "en",
    taxMode: preferences.defaultTaxMode ?? "none",
    taxPricing: preferences.defaultTaxPricing ?? "exclusive",
    placeOfSupply: "",
    clientInfo: { ...emptyClient },
    items: [],
    additionalFields: {},
    notes: "",
    termsAndConditions: "",
  };
}

// Prepare Existing Invoice for Editing
function prepareEditInvoice(result, preferences) {
  return {
    ...getInitialInvoice(preferences),
    invoiceNumber: result.invoiceNumber,
    invoiceDate: result.invoiceDate?.slice(0, 10) ?? "",
    dueDate: result.dueDate?.slice(0, 10) ?? "",
    template: result.template,
    paperSize: result.paperSize,
    currency: result.currency,
    language: result.language,
    taxMode: result.taxMode,
    taxPricing: result.taxPricing,
    placeOfSupply: result.placeOfSupply ?? "",
    clientInfo: {
      ...emptyClient,
      ...result.clientInfo,
    },
    additionalFields: result.additionalFields ?? {},
    notes: result.notes ?? "",
    termsAndConditions: result.termsAndConditions ?? "",

    // Convert Stored Item Values for Form
    items: result.items.map((item) => ({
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

// Normalize Calculation Fields for Templates
function preparePreview(result) {
  return {
    items: result.items.map((item) => ({
      ...item,
      lineTotal: item.totalAmount,
    })),
    totals: {
      subtotal: result.totals.subtotal,
      discount: result.totals.discountAmount,
      taxableAmount: result.totals.taxableAmount,
      cgst: result.totals.cgstAmount,
      sgst: result.totals.sgstAmount,
      igst: result.totals.igstAmount,
      totalTax: result.totals.totalTax,
      total: result.totals.totalAmount,
    },
    error: "",
  };
}

// Read Existing API List
function getRecords(response, key) {
  const data = response.data.data;
  const records = Array.isArray(data) ? data : data?.[key];

  if (Array.isArray(records) === false) {
    throw new Error(`Unable to load ${key}`);
  }

  return records;
}

function InvoiceEditorPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const token = localStorage.getItem(TOKEN_KEY);

  // Invoice Information
  const [invoice, setInvoice] = useState(null);
  const [business, setBusiness] = useState({});
  const [businessType, setBusinessType] = useState(null);

  // Dropdown Options
  const [currencies, setCurrencies] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [invoiceTemplates, setInvoiceTemplates] = useState([]);

  // Existing Clients and Items
  const [clients, setClients] = useState([]);
  const [catalogue, setCatalogue] = useState([]);

  // Page States
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load Invoice Editor Information
  useEffect(() => {
    let active = true;

    async function loadEditor() {
      setLoading(true);
      setLoadError("");

      try {
        const preferencesResponse =
          await getInvoicePreferences(token);

        if (active === false) return;

        const preferences = preferencesResponse.data;

        // Check Invoice Setup
        if (preferences.invoiceSetupCompleted === false) {
          navigate("/invoices/setup", { replace: true });
          return;
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        // Load Required Information
        const [
          optionsResponse,
          businessResponse,
          detailsOptionsResponse,
          clientsResponse,
          itemsResponse,
        ] = await Promise.all([
          getInvoiceOptions(token),
          axios.get(`${API_URL}/details`, { headers }),
          axios.get(`${API_URL}/details/options`, { headers }),
          getAllClients(token, 1, 50),
          getAllItems(token, 1, 50),
        ]);

        if (active === false) return;

        const options = optionsResponse.data;
        const businessDetails = businessResponse.data.data;
        const detailsOptions = detailsOptionsResponse.data.data;

        let initialInvoice = getInitialInvoice(preferences);
        let selectedBusiness = preferences.businessType;
        let invoiceBusiness = businessDetails;

        // Load Existing Draft Invoice
        if (id) {
          const response = await getInvoice(id, token);

          if (active === false) return;

          const result = response.data;

          if (result.status !== "draft") {
            throw new Error("Only draft invoices can be edited");
          }

          initialInvoice = prepareEditInvoice(result, preferences);

          selectedBusiness =
            result.businessType ?? preferences.businessType;

          invoiceBusiness = {
            ...(result.businessInfo ??
              result.businessSnapshot ??
              businessDetails),
            ...result.paymentInfo,
          };
        }

        // Get Selected Business Configuration
        const selectedBusinessType = options.businessTypes.find(
          (type) => type.key === selectedBusiness,
        );

        if (!selectedBusinessType) {
          throw new Error("Invalid business type");
        }

        // Store Editor Information
        setInvoice(initialInvoice);
        setBusiness(invoiceBusiness);
        setBusinessType(selectedBusinessType);
        setCurrencies(detailsOptions.currencies);
        setLanguages(detailsOptions.languages);
        setInvoiceTemplates(options.invoiceTemplates);
        setClients(getRecords(clientsResponse, "clients"));

        setCatalogue(
          getRecords(itemsResponse, "items").filter(
            (item) => item.isActive !== false,
          ),
        );
      } catch (error) {
        if (active === false) return;

        setLoadError(
          error.response?.data?.message ??
            error.message ??
            "Unable to load invoice editor",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEditor();

    return () => {
      active = false;
    };
  }, [token, id, navigate]);

  // Calculate Live Invoice Preview
  const calculation = useMemo(() => {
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

      return preparePreview(result);
    } catch (error) {
      return {
        items: [],
        totals: {},
        error: error.message,
      };
    }
  }, [invoice]);

  // Update Invoice Information
  function handleInvoiceChange(name, value) {
    // Confirm Currency Changes
    if (name === "currency") {
      if (invoice.items.length > 0) {
        const confirmed = window.confirm(
          "Changing currency does not convert existing item rates. Continue?",
        );

        if (confirmed === false) return;
      }
    }

    setInvoice((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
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
  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (calculation.error) {
      setError(calculation.error);
      return;
    }

    // Validate Item Description
    for (const item of invoice.items) {
      if (item.description.trim() === "") {
        setError("Please enter a description for every item");
        return;
      }
    }

    setSaving(true);

    try {
      // Prepare Items for Backend
      const items = prepareInvoiceItems(
        invoice.items,
        invoice.currency,
      );

      // Prepare Invoice Data
      const data = {
        invoiceDate: invoice.invoiceDate,
        dueDate: invoice.dueDate ? invoice.dueDate : null,
        template: invoice.template,
        paperSize: invoice.paperSize,
        currency: invoice.currency,
        language: invoice.language,
        taxMode: invoice.taxMode,
        taxPricing: invoice.taxPricing,
        placeOfSupply: invoice.placeOfSupply,
        clientInfo: invoice.clientInfo,
        items,
        additionalFields: invoice.additionalFields,
        notes: invoice.notes,
        termsAndConditions: invoice.termsAndConditions,
      };

      // Create or Update Invoice
      const result = id
        ? await updateInvoice(id, data, token)
        : await createInvoice(data, token);

      if (result.status === false) {
        setError(result.message);
        return;
      }

      navigate("/invoices", { replace: true });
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
      <div className="invoice-editor-state">
        <span className="invoice-editor-spinner" />
        <p>Loading invoice editor...</p>
      </div>
    );
  }

  // Loading Error
  if (loadError) {
    return (
      <div className="invoice-editor-state">
        <p role="alert">{loadError}</p>

        <button
          type="button"
          className="invoice-editor-back-btn"
          onClick={() => navigate("/invoices")}
        >
          <FiArrowLeft />
          Back to Invoices
        </button>
      </div>
    );
  }

  // Check Invoice Information
  if (!invoice) return null;

  // Business-Specific Fields
  const invoiceFields = businessType?.invoiceFields ?? [];
  const itemFields = businessType?.itemFields ?? [];

  // Catalogue Uses Business Default Currency
  const sameCurrency =
    invoice.currency === business.defaultCurrency;

  return (
    <main className="invoice-editor-page">
      {/* Page Header */}
      <header className="invoice-editor-header">
        <div className="invoice-editor-heading">
          <button
            type="button"
            className="invoice-editor-back-btn"
            aria-label="Back to invoices"
            onClick={() => navigate("/invoices")}
          >
            <FiArrowLeft />
          </button>

          <div>
            <h1>{id ? "Edit Invoice" : "Create Invoice"}</h1>
            <p>{businessType?.name}</p>
          </div>
        </div>

        <span className="invoice-editor-status">Draft</span>
      </header>

      {/* Main Editor Layout */}
      <form
        className="invoice-editor-layout"
        onSubmit={handleSave}
      >
        {/* Left-Side Invoice Form */}
        <fieldset
          className="invoice-editor-form"
          aria-label="Invoice form"
          disabled={saving}
        >
          {/* Basic Invoice Information */}
          <InvoiceForm
            invoice={invoice}
            currencies={currencies}
            languages={languages}
            invoiceTemplates={invoiceTemplates}
            onChange={handleInvoiceChange}
          />

          {/* Business-Specific Information */}
          {invoiceFields.length > 0 ? (
            <section className="invoice-editor-custom-fields">
              <h3>{businessType.name} Information</h3>

              <div className="invoice-editor-fields-grid">
                {invoiceFields.map((field) => {
                  const key =
                    typeof field === "string" ? field : field.key;

                  const label =
                    typeof field === "string"
                      ? field.replace(/([A-Z])/g, " $1")
                      : field.label ?? key;

                  return (
                    <label
                      key={key}
                      className="invoice-editor-field"
                    >
                      <span>{label}</span>

                      <input
                        type={field.type === "date" ? "date" : "text"}
                        value={invoice.additionalFields[key] ?? ""}
                        placeholder={`Enter ${label.toLowerCase()}`}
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

          {/* Customer Information */}
          <InvoiceClientSelector
            clients={clients}
            clientInfo={invoice.clientInfo}
            allowWalkIn={businessType?.allowWalkIn}
            onChange={(clientInfo) =>
              handleInvoiceChange("clientInfo", clientInfo)
            }
          />

          {/* Product and Service Information */}
          {sameCurrency === false ? (
            <p className="invoice-editor-currency-notice">
              Enter item rates manually in {invoice.currency}.
              Catalogue prices use your business default currency.
            </p>
          ) : null}

          <InvoiceItemForm
            items={invoice.items}
            catalogue={sameCurrency ? catalogue : []}
            itemFields={itemFields}
            defaultUnit={businessType?.defaultUnit ?? "pcs"}
            currency={invoice.currency}
            taxMode={invoice.taxMode}
            taxPricing={invoice.taxPricing}
            onChange={(items) =>
              handleInvoiceChange("items", items)
            }
          />

          {/* Invoice Totals */}
          <InvoiceTotals
            totals={calculation.totals}
            currency={invoice.currency}
            taxMode={invoice.taxMode}
            taxPricing={invoice.taxPricing}
          />

          {/* Error Message */}
          {error ? (
            <p className="invoice-editor-error" role="alert">
              {error}
            </p>
          ) : null}

          {/* Save Invoice */}
          <div className="invoice-editor-actions">
            <button
              type="button"
              className="invoice-editor-cancel-btn"
              onClick={() => navigate("/invoices")}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="invoice-editor-save-btn"
              disabled={saving}
            >
              <FiSave />
              {saving
                ? "Saving..."
                : id
                  ? "Update Draft"
                  : "Save Draft"}
            </button>
          </div>
        </fieldset>

        {/* Desktop-Only Live Preview */}
        <InvoicePreview
          invoice={invoice}
          business={business}
          items={calculation.items}
          totals={calculation.totals}
          calculationError={calculation.error}
        />
      </form>
    </main>
  );
}

export default InvoiceEditorPage;