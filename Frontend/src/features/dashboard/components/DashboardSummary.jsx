import { FiTrendingUp, FiCreditCard, FiClock, FiFileText, FiUsers, FiPackage, FiCheckCircle, FiAlertCircle, } from "react-icons/fi";
import { formatDashboardCurrency, } from "../utils/dashboardCurrency";
import "../styles/DashboardSummary.css";

function DashboardSummary({ currency = "INR", summary = {}, }) {
  // Business Statistics
  const statistics = [
    {
      label: "Total Invoices",
      value: summary.totalInvoices ?? 0,
      icon: FiFileText,
    },
    {
      label: "Paid Invoices",
      value: summary.paidInvoices ?? 0,
      icon: FiCheckCircle,
    },
    {
      label: "Unpaid Invoices",
      value: summary.unpaidInvoices ?? 0,
      icon: FiClock,
    },
    {
      label: "Partially Paid",
      value: summary.partiallyPaidInvoices ?? 0,
      icon: FiCreditCard,
    },
    {
      label: "Overdue Invoices",
      value: summary.overdueInvoices ?? 0,
      icon: FiAlertCircle,
    },
    {
      label: "Total Clients",
      value: summary.totalClients ?? 0,
      icon: FiUsers,
    },
    {
      label: "Products & Services",
      value: summary.totalItems ?? 0,
      icon: FiPackage,
    },
    {
      label: "Active Items",
      value: summary.activeItems ?? 0,
      icon: FiPackage,
    },
  ];

  // Default Amounts
  const defaultAmounts = { currency, totalAmount: 0, receivedAmount: 0, outstandingAmount: 0, };

  // Currency-Wise Amounts
  const amounts = summary.amounts?.length
    ? summary.amounts
    : [defaultAmounts];

  return (
    <section className="dashboard-summary">
      {/* Financial Summary */}
      {amounts.map((amount) => {
        const financialCards = [
          {
            label: "Total Invoiced",
            value: amount.totalAmount,
            icon: FiTrendingUp,
          },
          {
            label: "Received Payments",
            value: amount.receivedAmount,
            icon: FiCreditCard,
          },
          {
            label: "Outstanding Amount",
            value: amount.outstandingAmount,
            icon: FiClock,
          },
        ];

        return (
          <div
            className="dashboard-financial-summary"
            key={amount.currency}
          >
            {financialCards.map((card) => (
              <div
                className="dashboard-summary-card financial-card"
                key={card.label}
              >
                <div className="dashboard-summary-icon">
                  <card.icon />
                </div>

                <span>{card.label}</span>

                <strong>
                  {formatDashboardCurrency(
                    card.value,
                    amount.currency,
                  )}
                </strong>

                <small>{amount.currency}</small>
              </div>
            ))}
          </div>
        );
      })}

      {/* Business Summary */}
      <div className="dashboard-business-summary">
        {statistics.map((card) => (
          <div
            className="dashboard-summary-card"
            key={card.label}
          >
            <div className="dashboard-summary-icon">
              <card.icon />
            </div>

            <span>{card.label}</span>

            <strong>{card.value}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export default DashboardSummary;