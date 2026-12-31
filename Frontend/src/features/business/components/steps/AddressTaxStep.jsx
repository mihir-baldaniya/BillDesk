// Imports
import { FiMapPin, FiFileText } from "react-icons/fi";

// Styles
import "../../styles/BusinessSetupSteps.css";

// Address Fields
const addressFields = [
  {
    name: "address",
    label: "Address line 1",
    placeholder: "Enter business address",
    maxLength: 250,
    autoComplete: "address-line1",
  },
  {
    name: "addressLine2",
    label: "Address line 2",
    placeholder: "Apartment, suite, building, etc.",
    maxLength: 250,
    autoComplete: "address-line2",
  },
  {
    name: "city",
    label: "City",
    placeholder: "Enter city",
    maxLength: 100,
    autoComplete: "address-level2",
  },
  {
    name: "state",
    label: "State / Province",
    placeholder: "Enter state or province",
    maxLength: 100,
    autoComplete: "address-level1",
  },
  {
    name: "postalCode",
    label: "Postal / ZIP code",
    placeholder: "Enter postal code",
    maxLength: 20,
    autoComplete: "postal-code",
  },
];

// Step 3 - Address and Tax Information
function AddressTaxStep({
  data,
  country = null,
  taxOptions = null,
  errors = {},
  loading = false,
  onChange,
}) {
  // Country-Based Tax Options
  const taxIdTypes = taxOptions?.taxIdTypes || [];
  const taxTypes = taxOptions?.taxTypes || [];
  const registrationStatuses = taxOptions?.taxRegistrationStatuses || [];

  const taxModes = taxOptions?.taxModes || [];
  const taxPricingOptions = taxOptions?.taxPricingOptions || [];

  // Selected Tax Identification Type
  const selectedTaxId = taxIdTypes.find((item) => item.key === data.taxIdType);

  // Tax Fields
  const taxFields = [
    {
      name: "taxRegistrationStatus",
      label: "Tax registration status",
      placeholder: "Select registration status",
      options: registrationStatuses,
    },
    {
      name: "taxIdType",
      label: "Tax identification type",
      placeholder: "Select tax identification type",
      options: taxIdTypes,
    },
    {
      name: "taxType",
      label: "Tax type",
      placeholder: "Select tax type",
      options: taxTypes,
    },
    {
      name: "defaultTaxMode",
      label: "Default tax calculation",
      placeholder: "Select tax calculation mode",
      options: taxModes,
    },
    {
      name: "defaultTaxPricing",
      label: "Tax pricing",
      placeholder: "Select tax pricing",
      options: taxPricingOptions,
    },
  ];

  // Handle Form Input
  function handleChange(event) {
    const { name, value } = event.target;

    onChange(name, value);
  }

  // Frontend UI
  return (
    <>
      {/* Business Address */}
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiMapPin aria-hidden="true" />
          </div>

          <h3>Business address</h3>
        </div>

        <div className="business-setup-fields">
          {/* Selected Country */}
          <div className="business-setup-field">
            <label htmlFor="businessCountry">Country</label>

            <input
              id="businessCountry"
              type="text"
              className="business-setup-input"
              value={country?.name || ""}
              readOnly
            />

            <small className="business-field-hint">
              You can change your country in Step 1.
            </small>

            {errors.countryCode && (
              <small className="business-field-error">
                {errors.countryCode}
              </small>
            )}
          </div>

          {/* Address Fields */}
          <div className="business-setup-grid">
            {addressFields.map((field) => (
              <div
                key={field.name}
                className={`business-setup-field ${
                  ["address", "addressLine2"].includes(field.name)
                    ? "business-address-full"
                    : ""
                }`}
              >
                <label htmlFor={field.name}>{field.label}</label>

                <input
                  id={field.name}
                  name={field.name}
                  type="text"
                  className={`business-setup-input ${
                    errors[field.name] ? "invalid" : ""
                  }`}
                  value={data[field.name] ?? ""}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  maxLength={field.maxLength}
                  autoComplete={field.autoComplete}
                  aria-invalid={Boolean(errors[field.name])}
                  disabled={loading}
                />

                {errors[field.name] && (
                  <small className="business-field-error">
                    {errors[field.name]}
                  </small>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tax Information */}
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiFileText aria-hidden="true" />
          </div>

          <h3>Tax information</h3>
        </div>

        {!taxOptions ? (
          <p className="business-field-hint">
            {loading
              ? "Loading tax options..."
              : "Tax options are currently unavailable."}
          </p>
        ) : (
          <div className="business-setup-fields">
            {/* Country-Based Tax Settings */}
            {taxFields.map((field) => (
              <div key={field.name} className="business-setup-field">
                <label htmlFor={field.name}>{field.label}</label>

                <select
                  id={field.name}
                  name={field.name}
                  className={`business-setup-input ${
                    errors[field.name] ? "invalid" : ""
                  }`}
                  value={data[field.name] ?? ""}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors[field.name])}
                  disabled={loading}
                >
                  <option
                    value=""
                    disabled={[
                      "taxRegistrationStatus",
                      "defaultTaxMode",
                      "defaultTaxPricing",
                    ].includes(field.name)}
                  >
                    {field.placeholder}
                  </option>

                  {field.options.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.name || option.label || option.key}
                    </option>
                  ))}
                </select>

                {errors[field.name] && (
                  <small className="business-field-error">
                    {errors[field.name]}
                  </small>
                )}
              </div>
            ))}

            {/* Custom Tax Label */}
            {data.taxIdType === "custom" && (
              <div className="business-setup-field">
                <label htmlFor="taxLabel">Custom tax label</label>

                <input
                  id="taxLabel"
                  name="taxLabel"
                  type="text"
                  className={`business-setup-input ${
                    errors.taxLabel ? "invalid" : ""
                  }`}
                  value={data.taxLabel ?? ""}
                  onChange={handleChange}
                  placeholder="Enter tax identification label"
                  maxLength={50}
                  aria-invalid={Boolean(errors.taxLabel)}
                  disabled={loading}
                />

                {errors.taxLabel && (
                  <small className="business-field-error">
                    {errors.taxLabel}
                  </small>
                )}
              </div>
            )}

            {/* Tax Identification Number */}
            <div className="business-setup-field">
              <label htmlFor="taxNumber">
                {selectedTaxId?.name ||
                  selectedTaxId?.label ||
                  "Tax identification number"}
              </label>

              <input
                id="taxNumber"
                name="taxNumber"
                type="text"
                className={`business-setup-input ${
                  errors.taxNumber ? "invalid" : ""
                }`}
                value={data.taxNumber ?? ""}
                onChange={handleChange}
                placeholder={
                  selectedTaxId
                    ? `Enter ${
                        selectedTaxId.name ||
                        selectedTaxId.label ||
                        "tax number"
                      }`
                    : "Enter tax identification number"
                }
                maxLength={64}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(errors.taxNumber)}
                disabled={loading}
              />

              {errors.taxNumber && (
                <small className="business-field-error">
                  {errors.taxNumber}
                </small>
              )}
            </div>

            {/* Tax Pricing Information */}
            <div className="business-tax-notice">
              <FiFileText aria-hidden="true" />

              <div>
                <strong>Tax pricing</strong>

                <p>
                  Inclusive pricing includes tax in the item price. Exclusive
                  pricing adds tax to the item price.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

export default AddressTaxStep;
