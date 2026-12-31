// Imports
import { FiCreditCard, FiShield, FiEye } from "react-icons/fi";

// Components
import BusinessSelector from "../BusinessSelector";

// Styles
import "../../styles/BusinessSetupSteps.css";

// Banking Field Configuration
const bankingFields = {
  accountHolderName: {
    label: "Account holder name",
    placeholder: "Enter account holder name",
    maxLength: 150,
  },

  bankName: {
    label: "Bank name",
    placeholder: "Enter bank name",
    maxLength: 150,
  },

  branchName: {
    label: "Branch name",
    placeholder: "Enter branch name",
    maxLength: 150,
  },

  accountNumber: {
    label: "Account number",
    placeholder: "Enter account number",
    maxLength: 34,
  },

  ifscCode: {
    label: "IFSC code",
    placeholder: "Enter IFSC code",
    maxLength: 20,
  },

  swiftCode: {
    label: "SWIFT / BIC code",
    placeholder: "Enter SWIFT code",
    maxLength: 20,
  },

  iban: {
    label: "IBAN",
    placeholder: "Enter IBAN",
    maxLength: 50,
  },

  routingNumber: {
    label: "Routing number",
    placeholder: "Enter routing number",
    maxLength: 20,
  },

  sortCode: {
    label: "Sort code",
    placeholder: "Enter sort code",
    maxLength: 20,
  },

  bsbCode: {
    label: "BSB code",
    placeholder: "Enter BSB code",
    maxLength: 20,
  },

  institutionNumber: {
    label: "Institution number",
    placeholder: "Enter institution number",
    maxLength: 10,
  },

  transitNumber: {
    label: "Transit number",
    placeholder: "Enter transit number",
    maxLength: 10,
  },

  upiId: {
    label: "UPI ID",
    placeholder: "example@upi",
    maxLength: 100,
  },

  paymentInstructions: {
    label: "Payment instructions",
    placeholder: "Enter payment instructions",
    maxLength: 500,
  },
};

// Step 4 - Banking Information
function BankingStep({
  data,
  options = {},
  bankingOptions = null,
  savedBank = {},
  errors = {},
  loading = false,
  onChange,
  onCountryChange,
  onVisibilityChange,
}) {
  // Country Options
  const countries = (options.countries || []).map((country) => ({
    value: country.code,
    label: country.name,
    description: country.code,
  }));

  // Available Country-Based Banking Fields
  const availableFields = bankingOptions?.fields || [];
  const accountTypes = bankingOptions?.accountTypes || [];

  const allowedFields = availableFields.map((field) => field.key);

  // Payment Visibility Options
  const visibilityOptions = [
    {
      name: "showBankDetails",
      label: "Show bank details on invoices",
      description: "Display your bank account information to customers.",
    },
    {
      name: "showUpiId",
      label: "Show UPI ID on invoices",
      description: "Allow customers to pay using your UPI ID.",
    },
    {
      name: "showPaymentInstructions",
      label: "Show payment instructions",
      description: "Display additional payment instructions on invoices.",
    },
  ].filter((field) => {
    if (field.name === "showUpiId") {
      return (
        bankingOptions?.supportsUpi === true ||
        data.paymentVisibility?.showUpiId === true
      );
    }

    if (field.name === "showPaymentInstructions") {
      return (
        allowedFields.includes("paymentInstructions") ||
        data.paymentVisibility?.showPaymentInstructions === true
      );
    }

    return true;
  });

  // Handle Banking Input
  function handleChange(event) {
    const { name, value } = event.target;

    onChange(name, value);
  }

  // Handle Payment Visibility
  function handleVisibilityChange(event) {
    const { name, checked } = event.target;

    onVisibilityChange(name, checked);
  }

  // Frontend UI
  return (
    <>
      {/* Banking Information */}
      <section className="business-setup-card">
        <div className="business-step-card-heading">
          <div className="business-step-icon">
            <FiCreditCard aria-hidden="true" />
          </div>

          <h3>Bank account details</h3>
        </div>

        <div className="business-setup-fields">
          {/* Bank Country */}
          <BusinessSelector
            id="bankCountryCode"
            label="Bank country"
            value={data.bankCountryCode}
            options={countries}
            placeholder="Select bank country"
            searchPlaceholder="Search country"
            error={errors.bankCountryCode}
            disabled={loading}
            onChange={onCountryChange}
          />

          {/* Dynamic Banking Fields */}
          {!bankingOptions ? (
            <p className="business-field-hint">
              {loading
                ? "Loading banking options..."
                : "Select a country to view banking options."}
            </p>
          ) : (
            <>
              {availableFields.map((field) => {
                // Confirmation Fields Are Rendered Separately
                if (field.transient === true) {
                  return null;
                }

                const name = field.key;

                // Bank Account Type
                if (name === "accountType") {
                  return (
                    <div key={name} className="business-setup-field">
                      <label htmlFor={name}>Account type</label>

                      <select
                        id={name}
                        name={name}
                        className={`business-setup-input ${errors[name] ? "invalid" : ""
                          }`}
                        value={data[name] || ""}
                        onChange={handleChange}
                        disabled={loading}
                        aria-invalid={Boolean(errors[name])}
                      >
                        <option value="">Select account type</option>

                        {accountTypes.map((type) => (
                          <option key={type.key} value={type.key}>
                            {type.name || type.label || type.key}
                          </option>
                        ))}
                      </select>

                      {errors[name] && (
                        <small className="business-field-error">
                          {errors[name]}
                        </small>
                      )}
                    </div>
                  );
                }

                const configuration = bankingFields[name];

                if (!configuration) return null;

                const confirmationField =
                  name === "accountNumber"
                    ? "confirmAccountNumber"
                    : name === "iban"
                      ? "confirmIban"
                      : null;

                const savedValue =
                  name === "accountNumber"
                    ? savedBank.hasAccountNumber
                    : name === "iban"
                      ? savedBank.hasIban
                      : false;

                return (
                  <div key={name} className="business-setup-fields">
                    {/* Banking Input */}
                    <div className="business-setup-field">
                      <label htmlFor={name}>
                        {field.label || configuration.label}
                      </label>

                      <input
                        id={name}
                        name={name}
                        type="text"
                        className={`business-setup-input ${errors[name] ? "invalid" : ""
                          }`}
                        value={data[name] ?? ""}
                        onChange={handleChange}
                        placeholder={
                          savedValue
                            ? "Saved securely. Enter new value to replace"
                            : configuration.placeholder
                        }
                        maxLength={configuration.maxLength}
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={Boolean(errors[name])}
                        disabled={loading}
                      />

                      {errors[name] && (
                        <small className="business-field-error">
                          {errors[name]}
                        </small>
                      )}
                    </div>

                    {/* Confirm Account Number or IBAN */}
                    {confirmationField && data[name] && (
                      <div className="business-setup-field">
                        <label htmlFor={confirmationField}>
                          Confirm {configuration.label}
                        </label>

                        <input
                          id={confirmationField}
                          name={confirmationField}
                          type="text"
                          className={`business-setup-input ${errors[confirmationField] ? "invalid" : ""
                            }`}
                          value={data[confirmationField] || ""}
                          onChange={handleChange}
                          placeholder={`Re-enter ${configuration.label.toLowerCase()}`}
                          maxLength={configuration.maxLength}
                          autoComplete="off"
                          spellCheck={false}
                          disabled={loading}
                          aria-invalid={Boolean(errors[confirmationField])}
                        />

                        {errors[confirmationField] && (
                          <small className="business-field-error">
                            {errors[confirmationField]}
                          </small>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Security Information */}
        <div className="business-bank-security">
          <FiShield aria-hidden="true" />

          <p>
            Bank account information is optional. Saved account details are
            protected and will only appear on invoices when payment visibility
            is enabled.
          </p>
        </div>
      </section>

      {/* Invoice Payment Visibility */}
      {bankingOptions && (
        <section className="business-setup-card">
          <div className="business-step-card-heading">
            <div className="business-step-icon">
              <FiEye aria-hidden="true" />
            </div>

            <h3>Payment visibility</h3>
          </div>

          <div className="business-visibility-options">
            {visibilityOptions.map((field) => (
              <div key={field.name}>
                <label className="business-visibility-option">
                  <div className="business-visibility-content">
                    <span>{field.label}</span>

                    <small>{field.description}</small>
                  </div>

                  <input
                    type="checkbox"
                    name={field.name}
                    className="business-switch"
                    checked={data.paymentVisibility?.[field.name] === true}
                    onChange={handleVisibilityChange}
                    disabled={loading}
                  />
                </label>

                {errors[`paymentVisibility.${field.name}`] && (
                  <small className="business-field-error">
                    {errors[`paymentVisibility.${field.name}`]}
                  </small>
                )}
              </div>
            ))}
          </div>

          {errors.paymentVisibility && (
            <small className="business-field-error">
              {errors.paymentVisibility}
            </small>
          )}
        </section>
      )}
    </>
  );
}

export default BankingStep;
