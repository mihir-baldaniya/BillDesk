// Imports
import { useState } from "react";
import { Offcanvas } from "react-bootstrap";
import { FiX, FiPlus, FiCheck } from "react-icons/fi";
// Expense Options
import {
  expenseCategories,
  expensePaymentMethods,
} from "../constants/expenseOptions";
// Utilities
import { getExpenseAmount } from "../utils/expenseFormat";
import { getCurrencyDecimals } from "../../../shared/utils/currency";
// Styles
import "../styles/ExpenseForm.css";
// Get Today's Local Date
function getToday() {
  const date = new Date();
  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 10);
}
// Validate Expense Amount
function validateAmount(amount, currency) {
  const value = String(amount).trim();
  if (!/^\d+(\.\d+)?$/.test(value)) {
    return "Please enter a valid expense amount";
  }
  const decimals = getCurrencyDecimals(currency);
  const [whole, fraction = ""] = value.split(".");
  if (fraction.length > decimals) {
    return decimals === 0
      ? `${currency} does not support decimal amounts`
      : `Amount cannot exceed ${decimals} decimal places`;
  }
  const minorAmount = Number(
    whole + fraction.padEnd(decimals, "0"),
  );
  if (!Number.isSafeInteger(minorAmount) || minorAmount <= 0) {
    return "Please enter a valid amount greater than zero";
  }
  return "";
}
// Expense Form
function ExpenseForm({
  show,
  expense = null,
  currency = "",
  saving = false,
  error = "",
  onClose,
  onSubmit,
}) {
  const isUpdate = Boolean(expense);
  // Preserve Original Expense Currency
  const [expenseCurrency] = useState(
    () => (isUpdate ? expense.currency || "" : currency),
  );
  const [formError, setFormError] = useState("");
  // Expense Form Data
  const [formData, setFormData] = useState(() => ({
    title: expense?.title || "",
    amount:
      isUpdate &&
      expenseCurrency &&
      Number.isSafeInteger(expense.amount)
        ? String(
            getExpenseAmount(expense.amount, expenseCurrency),
          )
        : "",
    expenseDate: expense?.expenseDate?.slice(0, 10) || getToday(),
    category: expense?.category || "Rent",
    paymentMethod: expense?.paymentMethod || "",
    note: expense?.note || "",
  }));
  // Form Configuration
  const formTitle = isUpdate ? "Update Expense" : "New Expense";
  const formDescription = isUpdate
    ? "Update your business expense information."
    : "Record a new expense for your business.";
  const buttonText = saving
    ? "Saving..."
    : isUpdate
      ? "Save Changes"
      : "Add Expense";
  const SubmitIcon = isUpdate ? FiCheck : FiPlus;
  // Validate Active Currency
  const currencyChanged =
    !isUpdate && expenseCurrency !== currency;
  const currencyError = !expenseCurrency
    ? "Expense currency is not available"
    : currencyChanged
      ? "Business currency has changed. Please reopen the expense form."
      : "";
  const disableSubmit = saving || Boolean(currencyError);
  // Update Form Fields
  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
    setFormError("");
  }
  // Close Expense Form
  function handleClose() {
    if (saving) return;
    onClose();
  }
  // Submit Expense
  function handleSubmit(event) {
    event.preventDefault();
    if (disableSubmit) return;
    setFormError("");
    if (!formData.title.trim()) {
      setFormError("Expense title is required");
      return;
    }
    const amountError = validateAmount(
      formData.amount,
      expenseCurrency,
    );
    if (amountError) {
      setFormError(amountError);
      return;
    }
    if (!expenseCategories.includes(formData.category)) {
      setFormError("Please select a valid expense category");
      return;
    }
    if (!expensePaymentMethods.includes(formData.paymentMethod)) {
      setFormError("Please select a valid payment method");
      return;
    }
    const data = {
      ...formData,
      title: formData.title.trim(),
      amount: String(formData.amount).trim(),
      note: formData.note.trim(),
      expectedCurrency: expenseCurrency,
    };
    onSubmit(data);
  }
  // Frontend UI
  return (
    <>
      <Offcanvas
        show={show}
        onHide={handleClose}
        placement="bottom"
        backdrop={saving ? "static" : true}
        keyboard={!saving}
        className="expense-form-sheet"
        aria-labelledby="expense-form-title"
      >
        {/* Form Header */}
        <div className="expense-form-header">
          <div className="expense-form-handle" />
          <div className="expense-form-heading">
            <h2 id="expense-form-title">{formTitle}</h2>
            <button
              type="button"
              className="expense-form-close"
              onClick={handleClose}
              disabled={saving}
              aria-label="Close expense form"
            >
              <FiX size={20} aria-hidden="true" />
            </button>
          </div>
          <p>{formDescription}</p>
        </div>
        {/* Expense Form */}
        <form className="expense-form" onSubmit={handleSubmit}>
          <Offcanvas.Body className="expense-form-body">
            <fieldset disabled={saving}>
              {/* Expense Title */}
              <div className="expense-form-group">
                <label htmlFor="expense-title">
                  Expense Title <span>*</span>
                </label>
                <input
                  id="expense-title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Enter expense title"
                  required
                />
              </div>
              {/* Amount and Date */}
              <div className="expense-form-grid">
                <div className="expense-form-group">
                  <label htmlFor="expense-amount">
                    Amount ({expenseCurrency || "—"}) <span>*</span>
                  </label>
                  <input
                    id="expense-amount"
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9]+([.][0-9]+)?"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    placeholder="0.00"
                    disabled={Boolean(currencyError)}
                    required
                  />
                </div>
                <div className="expense-form-group">
                  <label htmlFor="expense-date">
                    Expense Date <span>*</span>
                  </label>
                  <input
                    id="expense-date"
                    type="date"
                    name="expenseDate"
                    value={formData.expenseDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              {/* Category and Payment Method */}
              <div className="expense-form-grid">
                <div className="expense-form-group">
                  <label htmlFor="expense-category">
                    Category <span>*</span>
                  </label>
                  <select
                    id="expense-category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    {expenseCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="expense-form-group">
                  <label htmlFor="expense-payment">
                    Payment Method <span>*</span>
                  </label>
                  <select
                    id="expense-payment"
                    name="paymentMethod"
                    value={formData.paymentMethod}
                    onChange={handleChange}
                    required
                  >
                    <option value="" disabled>
                      Select payment method
                    </option>
                    {expensePaymentMethods.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {/* Additional Note */}
              <div className="expense-form-group">
                <label htmlFor="expense-note">
                  Note (Optional)
                </label>
                <textarea
                  id="expense-note"
                  name="note"
                  value={formData.note}
                  onChange={handleChange}
                  placeholder="Enter additional information..."
                  rows={3}
                />
              </div>
            </fieldset>
            {/* Error Message */}
            {(currencyError || formError || error) && (
              <div className="expense-form-error" role="alert">
                {currencyError || formError || error}
              </div>
            )}
          </Offcanvas.Body>
          {/* Submit Button */}
          <div className="expense-form-footer">
            <button
              type="submit"
              className="expense-form-submit"
              disabled={disableSubmit}
            >
              {saving ? (
                <span className="expense-form-spinner" />
              ) : (
                <SubmitIcon aria-hidden="true" />
              )}
              {buttonText}
            </button>
          </div>
        </form>
      </Offcanvas>
    </>
  );
}
export default ExpenseForm;