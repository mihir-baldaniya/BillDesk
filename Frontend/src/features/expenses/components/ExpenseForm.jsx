import { useState } from "react";
import { Offcanvas } from "react-bootstrap";
import { FiX, FiPlus, FiCheck } from "react-icons/fi";

import {
  expenseCategories,
  expensePaymentMethods,
} from "../constants/expenseOptions";

import { getExpenseAmount } from "../utils/expenseFormat";

import "../styles/ExpenseForm.css";

function ExpenseForm({
  show,
  expense = null,
  currency = "",
  saving = false,
  error = "",
  onClose,
  onSubmit,
}) {
  // Check Whether Form is for Add or Update
  const isUpdate = expense !== null;

  // Get Today's Local Date
  const date = new Date();

  const today = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 10);

  // Default Form Settings
  let formTitle = "New Expense";
  let buttonText = "Add Expense";
  let formDescription = "Record a new expense for your business.";
  let expenseCurrency = currency;
  let SubmitIcon = FiPlus;

  // Default Form Data for New Expense
  let initialData = {
    title: "",
    amount: "",
    expenseDate: today,
    category: "Rent",
    paymentMethod: "",
    note: "",
  };

  // Load Existing Expense Data for Update
  if (isUpdate) {
    formTitle = "Update Expense";
    buttonText = "Save Changes";
    formDescription = "Update your business expense information.";
    expenseCurrency = expense.currency;
    SubmitIcon = FiCheck;

    initialData = {
      title: expense.title,

      amount: String(
        getExpenseAmount(expense.amount, expense.currency),
      ),

      expenseDate: expense.expenseDate.slice(0, 10),

      category: expense.category,
      paymentMethod: expense.paymentMethod,
      note: expense.note ?? "",
    };
  }

  // Store Expense Form Data
  const [formData, setFormData] = useState(initialData);

  // Change Button Text While Saving
  if (saving) {
    buttonText = "Saving...";
  }

  // Disable Submit While Saving or Currency is Missing
  let disableSubmit = saving;

  if (expenseCurrency === "") {
    disableSubmit = true;
  }

  // Update Form Data When User Changes Any Field
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Prevent Closing the Form While Saving
  function handleClose() {
    if (saving) {
      return;
    }

    onClose();
  }

  // Send Form Data to Parent Component
  function handleSubmit(event) {
    event.preventDefault();

    if (disableSubmit) {
      return;
    }

    const data = {
      ...formData,
      title: formData.title.trim(),
      note: formData.note.trim(),
    };

    onSubmit(data);
  }

  return (
    <>
      <Offcanvas
        show={show}
        onHide={handleClose}
        placement="bottom"
        backdrop={saving ? "static" : true}
        keyboard={saving === false}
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
              <FiX size={20} />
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
                    Amount ({expenseCurrency}) <span>*</span>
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

            {/* Display Error Message */}
            {error && (
              <div className="expense-form-error" role="alert">
                {error}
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
                <SubmitIcon />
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