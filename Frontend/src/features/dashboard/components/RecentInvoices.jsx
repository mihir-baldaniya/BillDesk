import { useNavigate } from "react-router-dom";
import { FiEye, FiFileText, FiArrowRight } from "react-icons/fi";
import { formatDashboardCurrency, } from "../utils/dashboardCurrency";
import "../styles/RecentInvoices.css";
// Invoice Status Labels
const statusLabels = {
  draft: "Draft",
  issued: "Issued",
  sent: "Sent",
  cancelled: "Cancelled",
};

// Payment Status Labels
const paymentLabels = {
  unpaid: "Unpaid",
  partially_paid: "Partially Paid",
  paid: "Paid",
};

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

function RecentInvoices({ invoices = [] }) {
  const navigate = useNavigate();

  return (
    <section className="dashboard-recent-invoices">
      {/* Section Header */}
      <header className="recent-invoices-header">
        <h3>Recent Invoices</h3>

        <button
          type="button"
          className="recent-invoices-view-all"
          onClick={() => navigate("/invoices")}
        >
          View All
          <FiArrowRight />
        </button>
      </header>

      {/* Empty State */}
      {invoices.length === 0 ? (
        <div className="recent-invoices-empty">
          <FiFileText size={32} />

          <h4>No invoices found</h4>

          <button
            type="button"
            onClick={() => navigate("/invoices/new")}
          >
            Create Invoice
          </button>
        </div>
      ) : (
        <div className="recent-invoices-table-wrapper">
          <table className="recent-invoices-table">
            <thead>
              <tr>
                <th>Invoice Number</th>
                <th>Client</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice._id}>
                  {/* Invoice Number */}
                  <td className="recent-invoice-number">
                    {invoice.invoiceNumber}
                  </td>

                  {/* Client Name */}
                  <td>
                    {invoice.clientInfo?.name || "—"}
                  </td>

                  {/* Invoice Date */}
                  <td>
                    {formatDate(invoice.invoiceDate)}
                  </td>

                  {/* Invoice Amount */}
                  <td className="recent-invoice-amount">
                    {invoice.totals?.totalAmount == null
                      ? "—"
                      : formatDashboardCurrency(
                        invoice.totals.totalAmount,
                        invoice.currency,
                      )}
                  </td>

                  {/* Invoice Status */}
                  <td>
                    <span
                      className={`recent-invoice-status ${invoice.status}`}
                    >
                      {statusLabels[invoice.status] ?? "—"}
                    </span>
                  </td>

                  {/* Payment Status */}
                  <td>
                    {["issued", "sent"].includes(invoice.status) ? (
                      <span
                        className={`recent-payment-status ${invoice.paymentStatus}`}
                      >
                        {paymentLabels[invoice.paymentStatus] ?? "—"}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>

                  {/* View Invoice */}
                  <td>
                    <button
                      type="button"
                      className="recent-invoice-view-btn"
                      title="View Invoice"
                      aria-label={`View ${invoice.invoiceNumber}`}
                      onClick={() =>
                        navigate(`/invoices/${invoice._id}`)
                      }
                    >
                      <FiEye />
                    </button>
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

export default RecentInvoices;