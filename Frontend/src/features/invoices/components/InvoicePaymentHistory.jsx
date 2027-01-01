// Imports
import { useState } from "react";
import { FiRotateCcw, FiCreditCard } from "react-icons/fi";
// Global Confirmation
import { useConfirm } from "../../../app/providers/ConfirmProvider";
import MessageModal from "../../../shared/components/MessageModal";
// API Services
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
  const confirm = useConfirm();
  // Request States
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
  // Reverse Payment Record
  async function handleReverse(paymentId) {
    if (processing) return;
    setProcessing(paymentId);
    setError("");
    let result;
    try {
      const confirmed = await confirm({
        type: "warning",
        title: "Reverse payment?",
        message:
          "Are you sure you want to reverse this payment record? This action will update the invoice payment balance but will not refund any money.",
        confirmText: "Yes, reverse",
        cancelText: "Cancel",
      });
      if (!confirmed) return;
      result = await voidInvoicePayment(
        invoiceId,
        paymentId,
        token,
      );
      if (!result.status) {
        setError(
          result.message || "Unable to reverse payment",
        );
        return;
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to reverse payment",
      );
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
  // Frontend UI
  return (
    <>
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
            <div
              key={item.label}
              className="payment-history-summary-card"
            >
              <span>{item.label}</span>
              <strong>
                {formatCurrency(item.amount, currency)}
              </strong>
            </div>
          ))}
        </div>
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
                          disabled={Boolean(processing)}
                          onClick={() =>
                            handleReverse(payment._id)
                          }
                        >
                          <FiRotateCcw aria-hidden="true" />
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
      {/* Error Message */}
      <MessageModal
        show={Boolean(error)}
        type="error"
        title="Unable to reverse payment"
        message={error}
        confirmText="Got it"
        onClose={() => setError("")}
      />
    </>
  );
}
export default InvoicePaymentHistory;