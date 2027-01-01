// Imports
import { FiCreditCard, FiCalendar, FiList } from "react-icons/fi";
// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Currency Utilities
import {
  toMajorAmount,
  formatCurrency,
  convertCurrency,
} from "../../../shared/utils/currency";
// Styles
import "../styles/ExpenseSummary.css";
// Calculate Currency-wise Expense Total
function getExpenseTotal(summary, field, targetCurrency, rates) {
  if (!targetCurrency || !summary.length) return null;
  let total = 0;
  let converted = false;
  for (const item of summary) {
    const amount = item[field];
    const sourceCurrency = item.currency;
    if (!sourceCurrency || !Number.isSafeInteger(amount)) {
      return null;
    }
    const majorAmount = toMajorAmount(amount, sourceCurrency);
    if (majorAmount === 0) continue;
    const convertedAmount = convertCurrency(
      majorAmount,
      sourceCurrency,
      targetCurrency,
      rates,
    );
    if (convertedAmount === null) return null;
    total += convertedAmount;
    if (sourceCurrency !== targetCurrency) {
      converted = true;
    }
  }
  if (!Number.isFinite(total)) return null;
  return {
    amount: total,
    currency: targetCurrency,
    converted,
  };
}
// Expense Summary
function ExpenseSummary({
  summary = [],
  currency = "",
  loading = false,
}) {
  // Global Currency Information
  const {
    displayCurrency,
    locale,
    rates,
    formatOriginalAmount,
  } = useCurrency();
  const activeCurrency = displayCurrency || currency;
  // Default Summary
  const summaryData = summary.length
    ? summary
    : activeCurrency
      ? [
          {
            currency: activeCurrency,
            totalExpenses: 0,
            monthlyExpenses: 0,
            totalTransactions: 0,
          },
        ]
      : [];
  // Calculate Expense Totals
  const totalExpenses = getExpenseTotal(
    summaryData,
    "totalExpenses",
    activeCurrency,
    rates,
  );
  const monthlyExpenses = getExpenseTotal(
    summaryData,
    "monthlyExpenses",
    activeCurrency,
    rates,
  );
  const totalTransactions = summaryData.reduce(
    (total, item) => total + (item.totalTransactions ?? 0),
    0,
  );
  // Format Converted Expense Total
  function formatTotal(total) {
    const formatted = formatCurrency(
      total.amount,
      total.currency,
      locale || "en-IN",
    );
    return total.converted ? `≈ ${formatted}` : formatted;
  }
  // Format Original Currency Total
  function formatOriginal(amount, code) {
    if (!Number.isSafeInteger(amount) || !code) {
      return "—";
    }
    const formatted = formatOriginalAmount(amount, code);
    return `${formatted} (${code})`;
  }
  // Render Expense Amounts
  function renderAmounts(total, field, className) {
    if (loading || !summaryData.length) {
      return <h2 className={className}>—</h2>;
    }
    if (total !== null) {
      return (
        <h2 className={className}>
          {formatTotal(total)}
        </h2>
      );
    }
    return summaryData.map((item, index) => (
      <h2
        key={`${item.currency}-${index}`}
        className={className}
      >
        {formatOriginal(item[field], item.currency)}
      </h2>
    ));
  }
  // Frontend UI
  return (
    <>
      <section className="expense-summary" aria-busy={loading}>
        {/* Total Expenses */}
        <div className="expense-summary-card">
          <div className="expense-summary-icon expense-total-icon">
            <FiCreditCard aria-hidden="true" />
          </div>
          <div className="expense-summary-content">
            <p>Total Expenses</p>
            {renderAmounts(
              totalExpenses,
              "totalExpenses",
              "expense-total-value",
            )}
          </div>
        </div>
        {/* Monthly Expenses */}
        <div className="expense-summary-card">
          <div className="expense-summary-icon expense-month-icon">
            <FiCalendar aria-hidden="true" />
          </div>
          <div className="expense-summary-content">
            <p>This Month</p>
            {renderAmounts(
              monthlyExpenses,
              "monthlyExpenses",
              "expense-month-value",
            )}
          </div>
        </div>
        {/* Total Transactions */}
        <div className="expense-summary-card">
          <div className="expense-summary-icon expense-transaction-icon">
            <FiList aria-hidden="true" />
          </div>
          <div className="expense-summary-content">
            <p>Total Transactions</p>
            <h2 className="expense-transaction-value">
              {loading
                ? "—"
                : totalTransactions.toLocaleString(locale || "en-IN")}
            </h2>
          </div>
        </div>
      </section>
    </>
  );
}
export default ExpenseSummary;