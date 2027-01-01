// Imports
import { FiEye, FiFileText, FiChevronRight } from "react-icons/fi";
// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Utilities
import { formatExpenseDate } from "../utils/expenseFormat";
// Styles
import "../styles/ExpenseTable.css";
// Expense Amount
function ExpenseAmount({ expense }) {
  const { displayCurrency, rates, formatAmount, formatOriginalAmount } =
    useCurrency();
  const amount = expense.amount;
  const currency = expense.currency;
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
      <span className="expense-display-amount">
        {formatAmount(amount, currency)}
      </span>
      {showOriginal && (
        <small className="expense-original-amount">
          {formatOriginalAmount(amount, currency)} ({currency})
        </small>
      )}
    </>
  );
}
// Expense Table
function ExpenseTable({ expenses = [], onView }) {
  // Frontend UI
  return (
    <>
      {/* Desktop Expense Table */}
      <div className="expense-table-container">
        <div className="expense-table-scroll">
          <table className="expense-table">
            <thead>
              <tr>
                <th scope="col">Expense Title</th>
                <th scope="col">Category</th>
                <th scope="col">Date</th>
                <th scope="col">Payment Method</th>
                <th scope="col">Amount</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense._id}>
                  {/* Expense Title */}
                  <td>
                    <div className="expense-table-title">
                      <div className="expense-table-icon">
                        <FiFileText aria-hidden="true" />
                      </div>
                      <span>{expense.title}</span>
                    </div>
                  </td>
                  {/* Expense Category */}
                  <td>
                    <span className="expense-category-badge">
                      {expense.category}
                    </span>
                  </td>
                  {/* Expense Date */}
                  <td className="expense-table-date">
                    {formatExpenseDate(expense.expenseDate)}
                  </td>
                  {/* Payment Method */}
                  <td className="expense-table-payment">
                    {expense.paymentMethod}
                  </td>
                  {/* Expense Amount */}
                  <td className="expense-table-amount">
                    <ExpenseAmount expense={expense} />
                  </td>
                  {/* View Expense Details */}
                  <td>
                    <div className="expense-table-actions">
                      <button
                        type="button"
                        className="expense-view-btn"
                        onClick={() => onView(expense)}
                        title="View expense details"
                        aria-label={`View ${expense.title} details`}
                      >
                        <FiEye size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Mobile Expense List */}
      <div className="expense-mobile-list">
        {expenses.map((expense) => (
          <button
            key={expense._id}
            type="button"
            className="expense-mobile-row"
            onClick={() => onView(expense)}
            aria-label={`View ${expense.title} details`}
          >
            <div className="expense-mobile-info">
              <div className="expense-mobile-icon">
                <FiFileText aria-hidden="true" />
              </div>
              <span className="expense-mobile-name">{expense.title}</span>
            </div>
            <div className="expense-mobile-right">
              <span className="expense-mobile-amount">
                <ExpenseAmount expense={expense} />
              </span>
              <FiChevronRight
                className="expense-mobile-arrow"
                aria-hidden="true"
              />
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
export default ExpenseTable;
