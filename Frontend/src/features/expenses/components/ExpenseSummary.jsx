import { FiCreditCard, FiCalendar, FiList } from "react-icons/fi";

import { formatExpenseAmount } from "../utils/expenseFormat";

import "../styles/ExpenseSummary.css";

function ExpenseSummary({
  summary = [],
  currency = "",
  loading = false,
}) {
  // Default Summary for Empty Expenses
  const summaryData = summary.length
    ? summary
    : currency
      ? [
          {
            currency,
            totalExpenses: 0,
            monthlyExpenses: 0,
            totalTransactions: 0,
          },
        ]
      : [];

  // Calculate Total Transactions
  const totalTransactions = summaryData.reduce(
    (total, item) => total + item.totalTransactions,
    0,
  );

  return (
    <>
      <section className="expense-summary" aria-busy={loading}>
        {/* Total Expenses */}
        <div className="expense-summary-card">
          <div className="expense-summary-icon expense-total-icon">
            <FiCreditCard />
          </div>

          <div className="expense-summary-content">
            <p>Total Expenses</p>

            {loading || !summaryData.length ? (
              <h2 className="expense-total-value">—</h2>
            ) : (
              summaryData.map((item) => (
                <h2
                  key={item.currency}
                  className="expense-total-value"
                >
                  {formatExpenseAmount(
                    item.totalExpenses,
                    item.currency,
                  )}
                </h2>
              ))
            )}
          </div>
        </div>

        {/* Monthly Expenses */}
        <div className="expense-summary-card">
          <div className="expense-summary-icon expense-month-icon">
            <FiCalendar />
          </div>

          <div className="expense-summary-content">
            <p>This Month</p>

            {loading || !summaryData.length ? (
              <h2 className="expense-month-value">—</h2>
            ) : (
              summaryData.map((item) => (
                <h2
                  key={item.currency}
                  className="expense-month-value"
                >
                  {formatExpenseAmount(
                    item.monthlyExpenses,
                    item.currency,
                  )}
                </h2>
              ))
            )}
          </div>
        </div>

        {/* Total Transactions */}
        <div className="expense-summary-card">
          <div className="expense-summary-icon expense-transaction-icon">
            <FiList />
          </div>

          <div className="expense-summary-content">
            <p>Total Transactions</p>

            <h2 className="expense-transaction-value">
              {loading
                ? "—"
                : totalTransactions.toLocaleString("en-IN")}
            </h2>
          </div>
        </div>
      </section>
    </>
  );
}

export default ExpenseSummary;