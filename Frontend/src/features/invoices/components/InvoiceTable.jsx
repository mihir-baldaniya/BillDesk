// Imports
import { FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";

// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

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

// Format Invoice Amount
function formatAmount(amount, currency) {
  if (!Number.isSafeInteger(amount)) return "—";

  return formatCurrency(amount, currency);
}

// Get Client Name
function getClientName(client) {
  if (client?.isWalkIn) return "Walk-in Customer";

  return client?.name ? client.name : "—";
}

function InvoiceTable({
  invoices,
  onView,
  onEdit,
  onDelete,
  deleting,
}) {
  return (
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
                {formatAmount(
                  invoice.totals?.totalAmount,
                  invoice.currency ?? "INR",
                )}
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
                  {/* View Invoice */}
                  <button
                    type="button"
                    title="View Invoice"
                    aria-label="View invoice"
                    onClick={() => onView(invoice._id)}
                  >
                    <FiEye />
                  </button>

                  {/* Draft Invoice Actions */}
                  {invoice.status === "draft" ? (
                    <>
                      <button
                        type="button"
                        title="Edit Invoice"
                        aria-label="Edit invoice"
                        disabled={deleting === invoice._id}
                        onClick={() => onEdit(invoice._id)}
                      >
                        <FiEdit2 />
                      </button>

                      <button
                        type="button"
                        className="delete"
                        title="Delete Invoice"
                        aria-label="Delete invoice"
                        disabled={deleting === invoice._id}
                        onClick={() => onDelete(invoice._id)}
                      >
                        <FiTrash2 />
                      </button>
                    </>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default InvoiceTable;