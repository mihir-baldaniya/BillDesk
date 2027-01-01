// Imports
import { useEffect, useState } from "react";
import { FiSave, FiGlobe } from "react-icons/fi";
// Components
import CustomDropdown from "../../../shared/components/CustomDropdown";
// API Services
import { updateBusinessDetails } from "../services/businessApi";
// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Styles
import "../styles/DisplayCurrencySelector.css";
function DisplayCurrencySelector({
  details,
  options,
  token,
  canEdit = true,
  disabled = false,
  onSaved,
}) {
  // Global Currency Information
  const { displayCurrency, loadingRates, currencyError } = useCurrency();
  const savedCurrency = details.displayCurrency || "";
  const defaultCurrency = details.defaultCurrency || "";
  // Currency Selection States
  const [selectedCurrency, setSelectedCurrency] = useState(savedCurrency);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Available Currency Options
  const currencies = options?.currencies || [];
  const currencyOptions = [
    {
      value: "",
      label: `Use business currency (${defaultCurrency})`,
    },
    ...currencies.map((currency) => ({
      value: currency.code,
      label: `${currency.code} - ${currency.name}`,
    })),
  ];
  const isDisabled = disabled || saving || !canEdit;
  const hasChanges = selectedCurrency !== savedCurrency;
  // Restore Saved Currency
  useEffect(() => {
    setSelectedCurrency(savedCurrency);
  }, [savedCurrency]);
  // Update Currency Selection
  function handleChange(value) {
    setSelectedCurrency(value);
    setError("");
  }
  // Save Display Currency
  async function handleSave() {
    if (isDisabled || !hasChanges) return;
    const validCurrency =
      selectedCurrency === "" ||
      currencies.some((currency) => currency.code === selectedCurrency);
    if (!validCurrency) {
      setError("Please select a valid currency");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await updateBusinessDetails(
        { displayCurrency: selectedCurrency },
        token,
      );
      if (!response.data.status) {
        setError(
          response.data.message || "Unable to update display currency",
        );
        return;
      }
      await onSaved?.("Display currency updated successfully");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to update display currency",
      );
    } finally {
      setSaving(false);
    }
  }
  // Frontend UI
  return (
    <>
      <section className="business-profile-card">
        {/* Section Heading */}
        <div className="display-currency-heading">
          <FiGlobe aria-hidden="true" />
          <h3>Currency preferences</h3>
        </div>
        <p className="display-currency-description">
          Choose how monetary amounts are displayed across your account.
        </p>
        {/* Currency Configuration */}
        <div className="display-currency-grid">
          <div className="display-currency-field">
            <label htmlFor="baseCurrency">Business currency</label>
            <input
              id="baseCurrency"
              value={defaultCurrency}
              readOnly
            />
            <small>
              Primary currency used for your business records.
            </small>
          </div>
          <div className="display-currency-field">
            <CustomDropdown
              id="displayCurrency"
              label="Display currency"
              value={selectedCurrency}
              options={currencyOptions}
              placeholder="Select display currency"
              disabled={isDisabled}
              onChange={handleChange}
            />
            <small>
              Converted amounts are estimates based on exchange rates.
            </small>
          </div>
        </div>
        {/* Currency Status */}
        <div className="display-currency-status">
          <span>Active currency</span>
          <strong>{displayCurrency || defaultCurrency}</strong>
          {loadingRates && (
            <small>Updating exchange rates...</small>
          )}
        </div>
        {/* Currency Errors */}
        {(error || currencyError) && (
          <div className="display-currency-error" role="alert">
            {error || currencyError}
          </div>
        )}
        {/* Save Currency Preferences */}
        {canEdit && (
          <div className="display-currency-actions">
            <button
              type="button"
              className="display-currency-save-btn"
              onClick={handleSave}
              disabled={isDisabled || !hasChanges}
            >
              <FiSave aria-hidden="true" />
              {saving ? "Saving..." : "Save currency"}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
export default DisplayCurrencySelector;