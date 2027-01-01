// Imports
import { useEffect, useState } from "react";
import { FiEdit2, FiCheck } from "react-icons/fi";
// Components
import CustomDropdown from "../../../shared/components/CustomDropdown";
// API Services
import {
  getInvoiceOptions,
  getInvoicePreferences,
  updateInvoicePreferences,
} from "../../invoices/services/invoiceApi";
// Styles
import "../styles/BusinessInvoicePreferences.css";
// Editable Preference Fields
const preferenceFields = [
  "invoiceTemplate",
  "invoicePrefix",
  "invoicePaperSize",
  "defaultTaxMode",
  "defaultTaxPricing",
];
// Tax Labels
const taxModeLabels = {
  none: "No Tax",
  "cgst-sgst": "CGST + SGST",
  igst: "IGST",
};
const taxPricingLabels = {
  inclusive: "Tax Inclusive",
  exclusive: "Tax Exclusive",
};
// Prepare Editable Preferences
function createFormData(preferences) {
  return {
    invoiceTemplate: preferences.invoiceTemplate || "",
    invoicePrefix: preferences.invoicePrefix || "",
    invoicePaperSize: preferences.invoicePaperSize || "A4",
    defaultTaxMode: preferences.defaultTaxMode || "none",
    defaultTaxPricing: preferences.defaultTaxPricing || "exclusive",
  };
}
function BusinessInvoicePreferences({
  token,
  editing = false,
  disabled = false,
  canEdit = true,
  onEdit,
  onCancel,
  onSaved,
}) {
  // Invoice Preference States
  const [options, setOptions] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [formData, setFormData] = useState({});
  // Request States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // Error States
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState({});
  const busy = saving || disabled || !canEdit;
  // Load Invoice Options and Preferences
  useEffect(() => {
    let active = true;
    async function loadPreferences() {
      setLoading(true);
      setLoadError("");
      setError("");
      try {
        const [optionsResponse, preferencesResponse] = await Promise.all([
          getInvoiceOptions(token),
          getInvoicePreferences(token),
        ]);
        if (!active) return;
        if (!optionsResponse.status || !preferencesResponse.status) {
          throw new Error(
            optionsResponse.message ||
              preferencesResponse.message ||
              "Unable to load invoice preferences",
          );
        }
        const optionData = optionsResponse.data;
        const preferenceData = preferencesResponse.data;
        const requiredOptions = [
          "invoiceTemplates",
          "paperSizes",
          "taxModes",
          "taxPricingOptions",
        ];
        const validOptions = requiredOptions.every((field) =>
          Array.isArray(optionData?.[field]),
        );
        if (!validOptions || !preferenceData) {
          throw new Error("Invalid invoice preference information");
        }
        setOptions(optionData);
        setPreferences(preferenceData);
        setFormData(createFormData(preferenceData));
      } catch (error) {
        if (!active) return;
        setLoadError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load invoice preferences",
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPreferences();
    return () => {
      active = false;
    };
  }, [token, reloadKey]);
  // Available Invoice Templates
  const availableTemplates =
    options?.invoiceTemplates.filter(
      (template) =>
        template.key === preferences?.invoiceTemplate ||
        (template.selectable !== false && template.key !== "elegant"),
    ) || [];
  const selectedTemplate = availableTemplates.find(
    (template) => template.key === preferences?.invoiceTemplate,
  );
  // Enable Edit Mode
  function handleEdit() {
    setFormData(createFormData(preferences));
    setError("");
    setErrors({});
    onEdit();
  }
  // Update Invoice Preference
  function handleChange(name, value) {
    setFormData((previous) => ({
      ...previous,
      [name]: name === "invoicePrefix" ? value.toUpperCase() : value,
    }));
    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
    setError("");
  }
  // Cancel Editing
  function handleCancel() {
    if (saving) return;
    setFormData(createFormData(preferences));
    setError("");
    setErrors({});
    onCancel();
  }
  // Validate Invoice Preferences
  function validatePreferences() {
    const result = {};
    if (
      !availableTemplates.some(
        (template) => template.key === formData.invoiceTemplate,
      )
    ) {
      result.invoiceTemplate = "Please select a valid invoice template";
    }
    if (!/^[A-Z0-9]{1,12}$/.test(formData.invoicePrefix)) {
      result.invoicePrefix = "Use 1 to 12 letters or numbers";
    }
    if (!options.paperSizes.includes(formData.invoicePaperSize)) {
      result.invoicePaperSize = "Please select a valid paper size";
    }
    if (!options.taxModes.includes(formData.defaultTaxMode)) {
      result.defaultTaxMode = "Please select a supported tax mode";
    }
    if (!options.taxPricingOptions.includes(formData.defaultTaxPricing)) {
      result.defaultTaxPricing = "Please select a valid tax pricing option";
    }
    return result;
  }
  // Save Invoice Preferences
  async function handleSave(event) {
    event.preventDefault();
    if (busy || !editing) return;
    const validationErrors = validatePreferences();
    setErrors(validationErrors);
    setError("");
    if (Object.keys(validationErrors).length) return;
    // Send Only Changed Preferences
    const updates = {};
    const previous = createFormData(preferences);
    for (const field of preferenceFields) {
      if (formData[field] !== previous[field]) {
        updates[field] = formData[field];
      }
    }
    if (!Object.keys(updates).length) {
      onCancel();
      return;
    }
    setSaving(true);
    try {
      const response = await updateInvoicePreferences(updates, token);
      if (!response.status) {
        setError(response.message || "Unable to update invoice preferences");
        return;
      }
      setPreferences(response.data);
      setFormData(createFormData(response.data));
      onSaved(response.message || "Invoice preferences updated successfully");
    } catch (error) {
      setErrors(error.response?.data?.errors || {});
      setError(
        error.response?.data?.message ||
          "Unable to update invoice preferences",
      );
    } finally {
      setSaving(false);
    }
  }
  // Frontend UI
  return (
    <>
      <section className="business-profile-card">
        {/* Section Header */}
        <div className="business-profile-section-header">
          <h3>Invoice preferences</h3>
          {!editing &&
            !loading &&
            !loadError &&
            canEdit &&
            preferences?.invoiceSetupCompleted && (
              <button
                type="button"
                className="business-profile-edit-btn"
                onClick={handleEdit}
                disabled={disabled}
              >
                <FiEdit2 aria-hidden="true" />
                Edit
              </button>
            )}
        </div>
        {/* Loading State */}
        {loading && (
          <p className="business-invoice-state">
            Loading invoice preferences...
          </p>
        )}
        {/* Loading Error */}
        {!loading && loadError && (
          <div className="business-invoice-load-error">
            <p role="alert">{loadError}</p>
            <button
              type="button"
              className="business-profile-edit-btn"
              onClick={() => setReloadKey((previous) => previous + 1)}
            >
              Try Again
            </button>
          </div>
        )}
        {!loading && !loadError && options && preferences && (
          <>
            {!editing ? (
              <>
                {/* Saved Invoice Preferences */}
                <div className="business-profile-grid">
                  <PreferenceValue
                    label="Invoice template"
                    value={
                      selectedTemplate?.name || preferences.invoiceTemplate
                    }
                  />
                  <PreferenceValue
                    label="Invoice prefix"
                    value={preferences.invoicePrefix}
                  />
                  <PreferenceValue
                    label="Paper size"
                    value={preferences.invoicePaperSize}
                  />
                  <PreferenceValue
                    label="Default tax mode"
                    value={
                      taxModeLabels[preferences.defaultTaxMode] ||
                      preferences.defaultTaxMode
                    }
                  />
                  <PreferenceValue
                    label="Tax pricing"
                    value={
                      taxPricingLabels[preferences.defaultTaxPricing] ||
                      preferences.defaultTaxPricing
                    }
                  />
                  <PreferenceValue
                    label="Invoice currency"
                    value={preferences.defaultCurrency}
                  />
                </div>
                {!preferences.invoiceSetupCompleted && (
                  <p className="business-invoice-notice">
                    Please complete invoice setup before editing these
                    preferences.
                  </p>
                )}
              </>
            ) : (
              <form onSubmit={handleSave}>
                <fieldset className="business-invoice-form" disabled={busy}>
                  <div className="business-invoice-grid">
                    {/* Invoice Template */}
                    <PreferenceSelect
                      name="invoiceTemplate"
                      label="Invoice template"
                      value={formData.invoiceTemplate}
                      options={availableTemplates.map((template) => ({
                        value: template.key,
                        label: template.name,
                      }))}
                      error={errors.invoiceTemplate}
                      disabled={busy}
                      onChange={handleChange}
                    />
                    {/* Invoice Prefix */}
                    <div className="business-invoice-field">
                      <label htmlFor="profile-invoicePrefix">
                        Invoice prefix
                      </label>
                      <input
                        type="text"
                        id="profile-invoicePrefix"
                        name="invoicePrefix"
                        className={`business-setup-input ${
                          errors.invoicePrefix ? "invalid" : ""
                        }`}
                        value={formData.invoicePrefix}
                        onChange={(event) =>
                          handleChange("invoicePrefix", event.target.value)
                        }
                        maxLength={12}
                        aria-invalid={Boolean(errors.invoicePrefix)}
                        aria-describedby={
                          errors.invoicePrefix
                            ? "invoice-prefix-error"
                            : undefined
                        }
                      />
                      {errors.invoicePrefix && (
                        <small
                          id="invoice-prefix-error"
                          className="business-field-error"
                        >
                          {errors.invoicePrefix}
                        </small>
                      )}
                    </div>
                    {/* Paper Size */}
                    <PreferenceSelect
                      name="invoicePaperSize"
                      label="Paper size"
                      value={formData.invoicePaperSize}
                      options={options.paperSizes.map((size) => ({
                        value: size,
                        label: size,
                      }))}
                      error={errors.invoicePaperSize}
                      disabled={busy}
                      onChange={handleChange}
                    />
                    {/* Default Tax Mode */}
                    <PreferenceSelect
                      name="defaultTaxMode"
                      label="Default tax mode"
                      value={formData.defaultTaxMode}
                      options={options.taxModes.map((mode) => ({
                        value: mode,
                        label: taxModeLabels[mode] || mode,
                      }))}
                      error={errors.defaultTaxMode}
                      disabled={busy}
                      onChange={handleChange}
                    />
                    {/* Tax Pricing */}
                    <PreferenceSelect
                      name="defaultTaxPricing"
                      label="Tax pricing"
                      value={formData.defaultTaxPricing}
                      options={options.taxPricingOptions.map((pricing) => ({
                        value: pricing,
                        label: taxPricingLabels[pricing] || pricing,
                      }))}
                      error={errors.defaultTaxPricing}
                      disabled={busy}
                      onChange={handleChange}
                    />
                  </div>
                  {/* Invoice Number Preview */}
                  <div className="business-invoice-preview">
                    <span>Invoice number example</span>
                    <strong>
                      {formData.invoicePrefix || "INV"}-
                      {new Date().getFullYear()}-000001
                    </strong>
                  </div>
                  <p className="business-invoice-notice">
                    Updated preferences will apply to future invoices.
                    Existing invoices will remain unchanged.
                  </p>
                </fieldset>
                {/* API Error */}
                {error && (
                  <div className="business-profile-error" role="alert">
                    {error}
                  </div>
                )}
                {/* Editor Actions */}
                <div className="business-profile-actions">
                  <button
                    type="button"
                    className="business-profile-cancel-btn"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="business-profile-save-btn"
                    disabled={busy}
                  >
                    <FiCheck aria-hidden="true" />
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </section>
    </>
  );
}
// Reusable Preference Display
function PreferenceValue({ label, value }) {
  return (
    <>
      <div className="business-profile-field">
        <span>{label}</span>
        <p>{value || "Not provided"}</p>
      </div>
    </>
  );
}
// Reusable Preference Dropdown
function PreferenceSelect({
  name,
  label,
  value,
  options,
  error,
  disabled,
  onChange,
}) {
  return (
    <>
      <div className="business-invoice-field">
        <CustomDropdown
          id={`profile-${name}`}
          label={label}
          value={value}
          options={options}
          placeholder="Select an option"
          error={error}
          disabled={disabled}
          onChange={(value) => onChange(name, value)}
        />
      </div>
    </>
  );
}
export default BusinessInvoicePreferences;