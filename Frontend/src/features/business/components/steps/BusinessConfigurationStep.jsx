// Imports
import { FiGlobe, FiBriefcase, FiSettings } from "react-icons/fi";

// Components
import BusinessSelector from "../BusinessSelector";

// Styles
import "../../styles/BusinessSetupSteps.css";

// Date Format Options
const dateFormats = [
  { value: "locale", label: "Country default" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
];

// Paper Size Options
const paperSizes = [
  { value: "A4", label: "A4 paper" },
  { value: "58mm", label: "58mm thermal paper" },
  { value: "80mm", label: "80mm thermal paper" },
];

// Common Select Field
function SelectField({
  label,
  name,
  value,
  options,
  error,
  onChange,
  disabled = false,
}) {
  return (
    <>
      <div className="business-setup-field">
        <label htmlFor={name}>{label}</label>

        <select
          id={name}
          name={name}
          value={value || ""}
          className={`business-setup-input ${error ? "invalid" : ""}`}
          onChange={(event) => onChange(name, event.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          required
        >
          <option value="" disabled>
            Select {label.toLowerCase()}
          </option>

          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {error && (
          <small id={`${name}-error`} className="business-field-error">
            {error}
          </small>
        )}
      </div>
    </>
  );
}

// Step 1 - Business Configuration
function BusinessConfigurationStep({
  data,
  options = {},
  errors = {},
  loading = false,
  onChange,
  onCountryChange,
}) {
  // Country Options
  const countries = (options.countries || []).map((country) => ({
    value: country.code,
    label: country.name,
    description: country.code,
  }));

  // Currency Options
  const currencies = (options.currencies || []).map((currency) => ({
    value: currency.code,
    label: currency.name,
    description: currency.code,
    symbol: currency.symbol,
  }));

  // Business Categories
  const businessTypes = (options.businessTypes || []).map((business) => ({
    value: business.key,
    label: business.name,
  }));

  // Application Languages
  const appLanguages = (options.appLanguages || []).map((language) => ({
    value: language.code,
    label: language.name,
  }));

  // Invoice Languages
  const invoiceLanguages = (options.languages || []).map((language) => ({
    value: language.code,
    label: language.name,
  }));

  // Frontend UI
  return (
    <>
      {/* Country and Currency */}
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiGlobe aria-hidden="true" />
          </div>

          <h3>Country and currency</h3>
        </div>

        <div className="business-setup-fields">
          <BusinessSelector
            id="countryCode"
            label="Country"
            value={data.countryCode}
            options={countries}
            placeholder="Select your country"
            searchPlaceholder="Search country or country code"
            error={errors.countryCode}
            disabled={loading}
            onChange={onCountryChange}
          />

          <BusinessSelector
            id="defaultCurrency"
            label="Currency"
            value={data.defaultCurrency}
            options={currencies}
            placeholder="Select your currency"
            searchPlaceholder="Search currency or currency code"
            error={errors.defaultCurrency}
            disabled={loading}
            onChange={(value) => onChange("defaultCurrency", value)}
          />

          <p className="business-field-hint">
            Your selected currency will be used for new billing documents.
          </p>
        </div>
      </section>

      {/* Business Type */}
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiBriefcase aria-hidden="true" />
          </div>

          <h3>Type of business</h3>
        </div>

        <div className="business-setup-fields">
          <SelectField
            label="Business category"
            name="businessType"
            value={data.businessType}
            options={businessTypes}
            error={errors.businessType}
            disabled={loading}
            onChange={onChange}
          />

          <p className="business-field-hint">
            Your business category determines which billing fields are
            available.
          </p>
        </div>
      </section>

      {/* Language and Regional Settings */}
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiSettings aria-hidden="true" />
          </div>

          <h3>Language and preferences</h3>
        </div>

        <div className="business-setup-grid">
          <SelectField
            label="Application language"
            name="appLanguage"
            value={data.appLanguage}
            options={appLanguages}
            error={errors.appLanguage}
            disabled={loading}
            onChange={onChange}
          />

          <SelectField
            label="Invoice language"
            name="invoiceLanguage"
            value={data.invoiceLanguage}
            options={invoiceLanguages}
            error={errors.invoiceLanguage}
            disabled={loading}
            onChange={onChange}
          />

          <SelectField
            label="Date format"
            name="dateFormat"
            value={data.dateFormat}
            options={dateFormats}
            error={errors.dateFormat}
            disabled={loading}
            onChange={onChange}
          />

          <SelectField
            label="Paper size"
            name="invoicePaperSize"
            value={data.invoicePaperSize}
            options={paperSizes}
            error={errors.invoicePaperSize}
            disabled={loading}
            onChange={onChange}
          />
        </div>
      </section>
    </>
  );
}

export default BusinessConfigurationStep;
