// Imports
import { useState } from "react";
import { FiRotateCcw, FiCreditCard } from "react-icons/fi";

// API
import { voidInvoicePayment } from "../services/invoiceApi";

// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

// Styles
import "../styles/InvoicePaymentHistory.css";

// Payment Method Labels
const paymentMethods = {
  cash: "Cash",
  upi: "UPI",
  "bank-transfer": "Bank Transfer",
  card: "Card",
  cheque: "Cheque",
  other: "Other",
};

// Payment Status Labels
const paymentStatuses = {
  unpaid: "Unpaid",
  partially_paid: "Partially Paid",
  paid: "Paid",
};

// Format Payment Date
function formatDate(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function InvoicePaymentHistory({
  invoiceId,
  paymentData,
  token,
  onPaymentRecorded,
}) {
  const [processing, setProcessing] = useState("");
  const [error, setError] = useState("");

  if (!paymentData) return null;

  const {
    currency,
    totalAmount,
    paidAmount,
    balanceDue,
    paymentStatus,
    payments,
  } = paymentData;

  // Reverse Incorrect Payment
  async function handleReverse(paymentId) {
    if (processing !== "") return;

    const confirmed = window.confirm(
      "Reverse this payment record? This will not refund money.",
    );

    if (confirmed === false) return;

    setProcessing(paymentId);
    setError("");

    let result;

    try {
      result = await voidInvoicePayment(invoiceId, paymentId, token);
    } catch (error) {
      setError(error.response?.data?.message ?? "Unable to reverse payment");
      return;
    } finally {
      setProcessing("");
    }

    onPaymentRecorded(result.data);
  }

  // Payment Summary
  const summary = [
    { label: "Invoice Amount", amount: totalAmount },
    { label: "Received Amount", amount: paidAmount },
    { label: "Balance Due", amount: balanceDue },
  ];

  return (
    <section className="invoice-payment-history">
      {/* Payment Header */}
      <div className="payment-history-header">
        <h3>Payment History</h3>

        <span className={`payment-history-status ${paymentStatus}`}>
          {paymentStatuses[paymentStatus]}
        </span>
      </div>

      {/* Payment Summary */}
      <div className="payment-history-summary">
        {summary.map((item) => (
          <div className="payment-history-summary-card" key={item.label}>
            <span>{item.label}</span>
            <strong>{formatCurrency(item.amount, currency)}</strong>
          </div>
        ))}
      </div>

      {/* Error Message */}
      {error ? (
        <p className="payment-history-error" role="alert">
          {error}
        </p>
      ) : null}

      {/* Payment History */}
      {payments.length === 0 ? (
        <div className="payment-history-empty">
          <FiCreditCard size={32} />
          <p>No payments recorded</p>
        </div>
      ) : (
        <div className="payment-history-table-wrapper">
          <table className="payment-history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr key={payment._id}>
                  <td>{formatDate(payment.paymentDate)}</td>

                  <td>{paymentMethods[payment.method]}</td>

                  <td className="payment-history-amount">
                    {formatCurrency(payment.amount, currency)}
                  </td>

                  <td>
                    <span
                      className={`payment-history-status ${
                        payment.voidedAt ? "reversed" : "received"
                      }`}
                    >
                      {payment.voidedAt ? "Reversed" : "Received"}
                    </span>
                  </td>

                  <td>
                    {payment.voidedAt ? (
                      <span>—</span>
                    ) : (
                      <button
                        type="button"
                        className="payment-history-reverse"
                        title="Reverse Payment"
                        aria-label="Reverse payment"
                        disabled={processing !== ""}
                        onClick={() => handleReverse(payment._id)}
                      >
                        <FiRotateCcw />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default InvoicePaymentHistory;
