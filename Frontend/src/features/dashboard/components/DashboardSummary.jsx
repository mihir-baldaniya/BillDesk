import {
  FiTrendingUp,
  FiCreditCard,
  FiClock,
  FiFileText,
  FiUsers,
  FiPackage,
  FiCheckCircle,
  FiAlertCircle,
  FiTrendingDown,
  FiDollarSign,
} from "react-icons/fi";

import { formatDashboardCurrency } from "../utils/dashboardCurrency";

import "../styles/DashboardSummary.css";

function DashboardSummary({ currency = "INR", summary = {} }) {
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

  // Financial Information
  const amounts = summary.amounts ?? [];
  const cashFlow = summary.cashFlow ?? [];

  // Available Currencies
  const currencies = [
    ...new Set([
      ...amounts.map((item) => item.currency),
      ...cashFlow.map((item) => item.currency),
    ]),
  ];

  if (currencies.length === 0) {
    currencies.push(currency);
  }

  return (
    <section className="dashboard-summary">
      {/* Financial Summary */}
      {currencies.map((code) => {
        const amount =
          amounts.find((item) => item.currency === code) ?? {};

        const cash =
          cashFlow.find((item) => item.currency === code) ?? {};

        const financialCards = [
          {
            label: "Total Invoiced",
            value: amount.totalAmount ?? 0,
            icon: FiTrendingUp,
          },
          {
            label: "Received Payments",
            value: cash.receivedAmount ?? 0,
            icon: FiCreditCard,
          },
          {
            label: "Outstanding Amount",
            value: amount.outstandingAmount ?? 0,
            icon: FiClock,
          },
          {
            label: "Total Expenses",
            value: cash.totalExpenses ?? 0,
            icon: FiTrendingDown,
          },
          {
            label: "Net Cash Flow",
            value: cash.netCashFlow ?? 0,
            icon: FiDollarSign,
          },
        ];

        return (
          <div
            className="dashboard-financial-summary"
            key={code}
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
                  {formatDashboardCurrency(card.value, code)}
                </strong>

                <small>{code}</small>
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