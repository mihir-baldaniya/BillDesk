import { FiEye, FiFileText, FiChevronRight } from "react-icons/fi";

import {
  formatExpenseAmount,
  formatExpenseDate,
} from "../utils/expenseFormat";

import "../styles/ExpenseTable.css";

function ExpenseTable({ expenses = [], onView }) {
  return (
    <>
      {/* Desktop Expense Table */}
      <div className="expense-table-container">
        <div className="expense-table-scroll">
          <table className="expense-table">
            {/* Table Header */}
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

            {/* Table Records */}
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense._id}>
                  {/* Expense Title */}
                  <td>
                    <div className="expense-table-title">
                      <div className="expense-table-icon">
                        <FiFileText />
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
                    {formatExpenseAmount(
                      expense.amount,
                      expense.currency,
                    )}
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
                        <FiEye size={17} />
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
                <FiFileText />
              </div>

              <span className="expense-mobile-name">
                {expense.title}
              </span>
            </div>

            <div className="expense-mobile-right">
              <span className="expense-mobile-amount">
                {formatExpenseAmount(
                  expense.amount,
                  expense.currency,
                )}
              </span>

              <FiChevronRight className="expense-mobile-arrow" />
            </div>
          </button>
        ))}
      </div>
    </>
  );
}

export default ExpenseTable;