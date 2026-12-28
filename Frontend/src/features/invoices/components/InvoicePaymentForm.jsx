// Imports
import { useState } from "react";
import { FiPlus } from "react-icons/fi";

// Payment API
import { recordInvoicePayment } from "../services/invoiceApi";

// Utilities
import {
  toMinorUnits,
  formatCurrency,
} from "../utils/invoiceCalculation";

// Styles
import "../styles/InvoicePaymentForm.css";

// Payment Methods
const paymentMethods = [
  { label: "Cash", value: "cash" },
  { label: "UPI", value: "upi" },
  { label: "Bank Transfer", value: "bank-transfer" },
  { label: "Card", value: "card" },
  { label: "Cheque", value: "cheque" },
  { label: "Other", value: "other" },
];

function InvoicePaymentForm({
  invoiceId,
  paymentData,
  token,
  onPaymentRecorded,
}) {
  // Form States
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [paymentDate, setPaymentDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!paymentData) return null;

  const { currency, balanceDue } = paymentData;

  // Record Invoice Payment
  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSaving(true);

    let result;

    try {
      const paymentAmount = toMinorUnits(amount, currency);

      // Validate Payment Amount
      if (paymentAmount <= 0) {
        setError("Enter a valid payment amount");
        return;
      }

      if (paymentAmount > balanceDue) {
        setError("Payment cannot exceed outstanding balance");
        return;
      }

      // Prepare Payment Information
      const data = {
        amount: paymentAmount,
        method,
      };

      if (paymentDate !== "") {
        data.paymentDate = paymentDate;
      }

      // Record Payment
      result = await recordInvoicePayment(invoiceId, data, token);

      setAmount("");
      setMethod("cash");
      setPaymentDate("");
    } catch (error) {
      setError(
        error.response?.data?.message ??
          error.message ??
          "Unable to record payment",
      );
      return;
    } finally {
      setSaving(false);
    }

    onPaymentRecorded(result.data);
  }

  // Hide Form When No Balance Is Due
  if (balanceDue <= 0) return null;

  return (
    <section className="invoice-payment-form">
      {/* Payment Header */}
      <div className="invoice-payment-header">
        <h3>Record Payment</h3>
        <span>Balance Due</span>
        <strong>{formatCurrency(balanceDue, currency)}</strong>
      </div>

      {/* Payment Form */}
      <form onSubmit={handleSubmit}>
        <div className="invoice-payment-grid">
          {/* Payment Amount */}
          <label className="invoice-payment-field">
            <span>Amount ({currency})</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
          </label>

          {/* Payment Method */}
          <label className="invoice-payment-field">
            <span>Payment Method</span>
            <select
              value={method}
              onChange={(event) => setMethod(event.target.value)}
              required
            >
              {paymentMethods.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Payment Date */}
        <label className="invoice-payment-field">
          <span>Payment Date</span>
          <input
            type="date"
            value={paymentDate}
            onChange={(event) => setPaymentDate(event.target.value)}
          />
        </label>

        {/* Error Message */}
        {error ? (
          <p className="invoice-payment-error" role="alert">
            {error}
          </p>
        ) : null}

        {/* Submit Button */}
        <button
          type="submit"
          className="invoice-payment-submit"
          disabled={saving}
        >
          <FiPlus />
          {saving ? "Recording..." : "Record Payment"}
        </button>
      </form>
    </section>
  );
}

export default InvoicePaymentForm;