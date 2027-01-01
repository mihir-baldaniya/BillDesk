// Imports
import { FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";
// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Styles
import "../styles/InvoiceTable.css";
// Format Invoice Date
function formatDate(date) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
// Get Client Name
function getClientName(client) {
  if (client?.isWalkIn) return "Walk-in Customer";
  return client?.name || "—";
}
// Invoice Amount
function InvoiceAmount({ invoice }) {
  const {
    displayCurrency,
    rates,
    formatAmount,
    formatOriginalAmount,
  } = useCurrency();
  const amount = invoice.totals?.totalAmount;
  const currency = invoice.currency;
  if (!Number.isSafeInteger(amount) || !currency) {
    return <>—</>;
  }
  // Check Currency Conversion
  const rate = rates[currency];
  const showOriginal =
    displayCurrency &&
    displayCurrency !== currency &&
    Number.isFinite(rate) &&
    rate > 0;
  return (
    <>
      <div>{formatAmount(amount, currency)}</div>
      {showOriginal && (
        <small className="invoice-table-original-amount">
          {formatOriginalAmount(amount, currency)} ({currency})
        </small>
      )}
    </>
  );
}
// Invoice Table
function InvoiceTable({
  invoices = [],
  onView,
  onEdit,
  onDelete,
  deleting,
}) {
  // Frontend UI
  return (
    <>
      <div className="invoice-table-wrapper">
        <table className="invoice-table">
          <thead>
            <tr>
              <th>Invoice Number</th>
              <th>Client</th>
              <th>Invoice Date</th>
              <th>Due Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((invoice) => (
              <tr key={invoice._id}>
                {/* Invoice Information */}
                <td className="invoice-table-number">
                  {invoice.invoiceNumber}
                </td>
                {/* Client Name */}
                <td>{getClientName(invoice.clientInfo)}</td>
                {/* Invoice Dates */}
                <td>{formatDate(invoice.invoiceDate)}</td>
                <td>{formatDate(invoice.dueDate)}</td>
                {/* Invoice Amount */}
                <td className="invoice-table-amount">
                  <InvoiceAmount invoice={invoice} />
                </td>
                {/* Invoice Status */}
                <td>
                  <span className={`invoice-table-status ${invoice.status}`}>
                    {invoice.status}
                  </span>
                </td>
                {/* Invoice Actions */}
                <td>
                  <div className="invoice-table-actions">
                    <button
                      type="button"
                      title="View Invoice"
                      aria-label="View invoice"
                      onClick={() => onView(invoice._id)}
                    >
                      <FiEye aria-hidden="true" />
                    </button>
                    {/* Draft Invoice Actions */}
                    {invoice.status === "draft" && (
                      <>
                        <button
                          type="button"
                          title="Edit Invoice"
                          aria-label="Edit invoice"
                          disabled={deleting === invoice._id}
                          onClick={() => onEdit(invoice._id)}
                        >
                          <FiEdit2 aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="delete"
                          title="Delete Invoice"
                          aria-label="Delete invoice"
                          disabled={deleting === invoice._id}
                          onClick={() => onDelete(invoice._id)}
                        >
                          <FiTrash2 aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export default InvoiceTable;