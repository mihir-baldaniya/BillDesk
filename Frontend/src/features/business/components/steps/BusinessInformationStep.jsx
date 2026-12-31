// Imports
import { FiUser, FiFileText } from "react-icons/fi";

// Components
import BusinessSelector from "../BusinessSelector";
import LogoUploader from "../LogoUploader";

// Styles
import "../../styles/BusinessSetupSteps.css";

// Step 2 - Business Information
function BusinessInformationStep({
  data,
  options = {},
  errors = {},
  loading = false,
  logoFile = null,
  savedLogo = "",
  onChange,
  onLogoChange,
}) {
  // Country Options
  const countries = (options.countries || []).map((country) => ({
    value: country.code,
    label: country.name,
    description: country.code,
  }));

  // Available Document Types
  const documentLabels = options.setupDocumentLabels || [];

  // Handle Business Information Input
  function handleChange(event) {
    const { name, value } = event.target;

    onChange(name, value);
  }

  // Frontend UI
  return (
    <>
      {/* Business Logo */}
      <LogoUploader
        logoFile={logoFile}
        savedLogo={savedLogo}
        loading={loading}
        error={errors.businessLogo}
        onChange={onLogoChange}
      />

      {/* Business Information */}
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiUser aria-hidden="true" />
          </div>

          <h3>Business information</h3>
        </div>

        <div className="business-setup-fields">
          {/* Business Name */}
          <div className="business-setup-field">
            <label htmlFor="businessName">
              Business name
              <span className="business-required-mark"> *</span>
            </label>

            <input
              id="businessName"
              name="businessName"
              type="text"
              className={`business-setup-input ${
                errors.businessName ? "invalid" : ""
              }`}
              value={data.businessName}
              onChange={handleChange}
              placeholder="Enter business name"
              maxLength={150}
              autoComplete="organization"
              aria-required="true"
              aria-invalid={Boolean(errors.businessName)}
              disabled={loading}
            />

            {errors.businessName && (
              <small className="business-field-error">
                {errors.businessName}
              </small>
            )}
          </div>

          {/* Owner Name */}
          <div className="business-setup-field">
            <label htmlFor="ownerName">Owner name</label>

            <input
              id="ownerName"
              name="ownerName"
              type="text"
              className={`business-setup-input ${
                errors.ownerName ? "invalid" : ""
              }`}
              value={data.ownerName}
              onChange={handleChange}
              placeholder="Enter owner name"
              maxLength={150}
              autoComplete="name"
              aria-invalid={Boolean(errors.ownerName)}
              disabled={loading}
            />

            {errors.ownerName && (
              <small className="business-field-error">
                {errors.ownerName}
              </small>
            )}
          </div>

          {/* International Phone Number */}
          <div className="business-setup-grid">
            <BusinessSelector
              id="phoneCountryCode"
              label="Phone country"
              value={data.phoneCountryCode}
              options={countries}
              placeholder="Select country"
              searchPlaceholder="Search country"
              error={errors.phoneCountryCode}
              disabled={loading}
              onChange={(value) =>
                onChange("phoneCountryCode", value)
              }
            />

            <div className="business-setup-field">
              <label htmlFor="phone">Phone number</label>

              <input
                id="phone"
                name="phone"
                type="tel"
                className={`business-setup-input ${
                  errors.phone ? "invalid" : ""
                }`}
                value={data.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
                maxLength={40}
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                disabled={loading}
              />

              {errors.phone && (
                <small className="business-field-error">
                  {errors.phone}
                </small>
              )}
            </div>
          </div>

          <p className="business-field-hint">
            Phone number is optional. Select the country associated
            with your phone number.
          </p>

          {/* Business Email */}
          <div className="business-setup-field">
            <label htmlFor="email">Business email</label>

            <input
              id="email"
              name="email"
              type="email"
              className={`business-setup-input ${
                errors.email ? "invalid" : ""
              }`}
              value={data.email}
              onChange={handleChange}
              placeholder="business@example.com"
              maxLength={254}
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              disabled={loading}
            />

            {errors.email && (
              <small className="business-field-error">
                {errors.email}
              </small>
            )}
          </div>

          {/* Business Website */}
          <div className="business-setup-field">
            <label htmlFor="website">Business website</label>

            <input
              id="website"
              name="website"
              type="url"
              className={`business-setup-input ${
                errors.website ? "invalid" : ""
              }`}
              value={data.website}
              onChange={handleChange}
              placeholder="https://yourbusiness.com"
              maxLength={500}
              autoComplete="url"
              aria-invalid={Boolean(errors.website)}
              disabled={loading}
            />

            {errors.website && (
              <small className="business-field-error">
                {errors.website}
              </small>
            )}
          </div>
        </div>
      </section>

      {/* Document Type */}
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiFileText aria-hidden="true" />
          </div>

          <h3>Document type</h3>
        </div>

        <p className="business-document-description">
          Choose the type of document you create most often.
        </p>

        <div className="business-document-options">
          {documentLabels.map((label) => (
            <label
              key={label}
              className={`business-document-option ${
                data.documentLabel === label ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                name="documentLabel"
                value={label}
                checked={data.documentLabel === label}
                onChange={handleChange}
                disabled={loading}
              />

              <span>{label}</span>
            </label>
          ))}
        </div>

        {errors.documentLabel && (
          <small className="business-field-error">
            {errors.documentLabel}
          </small>
        )}
      </section>
    </>
  );
}

export default BusinessInformationStep;