import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Dropdown } from "react-bootstrap";

import {
  FiArrowLeft,
  FiPlus,
  FiSearch,
  FiChevronDown,
  FiFileText,
  FiRefreshCw,
  FiCheckCircle,
  FiX,
} from "react-icons/fi";

import ExpenseSummary from "../components/ExpenseSummary";
import ExpenseTable from "../components/ExpenseTable";
import ExpenseForm from "../components/ExpenseForm";
import ExpenseDetailsModal from "../components/ExpenseDetailsModal";
import ExpenseConfirmModal from "../components/ExpenseConfirmModal";
import ExpensePagination from "../components/ExpensePagination";

import { expenseCategories } from "../constants/expenseOptions";

import {
  getAllExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../services/expenseApi";

import "../styles/ExpensesPage.css";

function ExpensesPage() {
  const navigate = useNavigate();
  const { token } = useOutletContext();

  // Expense Data
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState([]);
  const [currency, setCurrency] = useState("");

  // Search and Filters
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Pagination Settings
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 1,
  });

  // Loading and Notifications
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");

  // Refresh Expenses
  const [refresh, setRefresh] = useState(0);

  // Form and Modal States
  const [formSession, setFormSession] = useState(null);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [confirmation, setConfirmation] = useState(null);

  // Fetch Expenses, Summary and Pagination
  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    const timer = setTimeout(() => {
      getAllExpenses(token, page, limit, search, category, startDate, endDate)
        .then((response) => {
          if (active === false) {
            return;
          }

          setExpenses(response.data.data);
          setSummary(response.data.summary);
          setCurrency(response.data.currency);
          setPagination(response.data.pagination);
          setPage(response.data.pagination.currentPage);
        })
        .catch((error) => {
          if (active) {
            setError(
              error.response?.data?.message ?? "Unable to load expenses",
            );
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [token, page, limit, search, category, startDate, endDate, refresh]);

  // Reload Expenses from Database
  function refreshExpenses() {
    setRefresh((previous) => previous + 1);
  }

  // Search Expenses
  function handleSearch(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  // Filter Expenses by Category
  function handleCategoryChange(event) {
    setCategory(event.target.value);
    setPage(1);
  }

  // Filter Expenses by Start Date
  function handleStartDateChange(event) {
    setStartDate(event.target.value);
    setPage(1);
  }

  // Filter Expenses by End Date
  function handleEndDateChange(event) {
    setEndDate(event.target.value);
    setPage(1);
  }

  // Reset Search and Filters
  function handleClearFilters() {
    setSearch("");
    setCategory("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  // Change Rows Per Page
  function handleLimitChange(value) {
    setLimit(value);
    setPage(1);
  }

  // Open New Expense Form
  function handleAdd() {
    setFormError("");
    setMessage("");

    setFormSession({
      expense: null,
    });
  }

  // Open Expense Details Modal
  function handleView(expense) {
    setSelectedExpense(expense);
  }

  // Close Expense Details Modal
  function handleCloseDetails() {
    setSelectedExpense(null);
  }

  // Open Update Expense Form
  function handleUpdate(expense) {
    setSelectedExpense(null);
    setFormError("");
    setMessage("");

    setFormSession({
      expense,
    });
  }

  // Close Expense Form
  function handleCloseForm() {
    if (saving) {
      return;
    }

    setFormSession(null);
    setFormError("");
  }

  // Open Delete Confirmation
  function handleDelete(expense) {
    setSelectedExpense(null);
    setConfirmError("");
    setMessage("");

    setConfirmation({
      action: "delete",
      expense,
    });
  }

  // Create Expense or Prepare Update
  function handleFormSubmit(formData) {
    if (saving) {
      return;
    }

    if (formSession === null) {
      return;
    }

    setFormError("");

    // Ask Confirmation Before Update
    if (formSession.expense !== null) {
      setConfirmError("");

      setConfirmation({
        action: "update",
        expense: formSession.expense,
        formData,
      });

      return;
    }

    // Create New Expense
    setSaving(true);

    createExpense(token, formData)
      .then((response) => {
        setMessage(response.data.message);
        setFormSession(null);

        handleClearFilters();
        refreshExpenses();
      })
      .catch((error) => {
        setFormError(error.response?.data?.message ?? "Unable to add expense");
      })
      .finally(() => {
        setSaving(false);
      });
  }

  // Cancel Update or Delete Confirmation
  function handleCancelConfirmation() {
    if (saving) {
      return;
    }

    // Reopen Details When Delete is Cancelled
    if (confirmation?.action === "delete") {
      setSelectedExpense(confirmation.expense);
    }

    setConfirmation(null);
    setConfirmError("");
  }

  // Execute Confirmed Update or Delete
  function handleConfirmAction() {
    if (saving) {
      return;
    }

    if (confirmation === null) {
      return;
    }

    setSaving(true);
    setConfirmError("");

    let request;

    // Update Expense
    if (confirmation.action === "update") {
      request = updateExpense(
        token,
        confirmation.expense._id,
        confirmation.formData,
      );
    } else {
      // Delete Expense
      request = deleteExpense(token, confirmation.expense._id);
    }

    request
      .then((response) => {
        setMessage(response.data.message);
        setConfirmation(null);
        setFormSession(null);

        refreshExpenses();
      })
      .catch((error) => {
        setConfirmError(
          error.response?.data?.message ?? "Unable to complete action",
        );
      })
      .finally(() => {
        setSaving(false);
      });
  }

  // Check Empty State and Filters
  const hasExpenses = expenses.length > 0;

  const hasFilters = Boolean(search.trim() + category + startDate + endDate);

  let emptyTitle = "No expenses yet";

  let emptyMessage = "Add expenses to track your business spending.";

  if (hasFilters) {
    emptyTitle = "No matching expenses found";
    emptyMessage = "Try different search or filter options.";
  }

  // Check Whether Results Can Be Displayed
  const showResults = loading === false && error === "";

  // Disable Add Expense Until Currency is Available
  const disableAdd = currency === "";

  return (
    <>
      <main className="expenses-page">
        <div className="expenses-container">
          {/* Page Header */}
          <div className="expenses-header">
            <div className="expenses-heading">
              <button
                type="button"
                className="expenses-back-btn"
                onClick={() => navigate("/settings")}
                aria-label="Back to settings"
              >
                <FiArrowLeft size={20} />
              </button>

              <div>
                <h1>Expenses</h1>
                <p>Track and manage your business expenses.</p>
              </div>
            </div>

            <button
              type="button"
              className="expenses-add-btn"
              onClick={handleAdd}
              disabled={disableAdd}
            >
              <FiPlus size={20} />
              Add Expense
            </button>
          </div>

          {/* Success Notification */}
          {message && (
            <div className="expenses-success" role="status">
              <FiCheckCircle size={18} />

              <span>{message}</span>

              <button
                type="button"
                className="expenses-notice-close"
                onClick={() => setMessage("")}
                aria-label="Close notification"
              >
                <FiX size={18} />
              </button>
            </div>
          )}

          {/* Expense Summary */}
          {error === "" && (
            <ExpenseSummary
              summary={summary}
              currency={currency}
              loading={loading}
            />
          )}

          {/* Search and Rows Per Page */}
          <div className="expenses-toolbar">
            <div className="expenses-search">
              <FiSearch size={16} />

              <input
                type="search"
                value={search}
                onChange={handleSearch}
                placeholder="Search expenses..."
                aria-label="Search expenses"
              />
            </div>

            <div className="expenses-page-limit">
              <span id="expense-limit-label">Rows per page</span>

              <Dropdown align="end">
                <Dropdown.Toggle
                  id="expense-limit-toggle"
                  className="expenses-limit-toggle"
                  aria-labelledby="expense-limit-label expense-limit-toggle"
                >
                  {limit}
                  <FiChevronDown size={16} />
                </Dropdown.Toggle>

                <Dropdown.Menu className="expenses-limit-menu">
                  {[5, 10, 15].map((value) => (
                    <Dropdown.Item
                      key={value}
                      active={limit === value}
                      className="expenses-limit-option"
                      onClick={() => handleLimitChange(value)}
                    >
                      {value}
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </div>

          {/* Category and Date Filters */}
          <div className="expenses-filters">
            <div className="expense-filter-group">
              <label htmlFor="filter-category">Category</label>

              <select
                id="filter-category"
                value={category}
                onChange={handleCategoryChange}
              >
                <option value="">All Categories</option>

                {expenseCategories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="expense-filter-group">
              <label htmlFor="filter-start-date">From Date</label>

              <input
                id="filter-start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={handleStartDateChange}
              />
            </div>

            <div className="expense-filter-group">
              <label htmlFor="filter-end-date">To Date</label>

              <input
                id="filter-end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={handleEndDateChange}
              />
            </div>

            <button
              type="button"
              className="expenses-clear-btn"
              onClick={handleClearFilters}
              disabled={hasFilters === false}
            >
              <FiRefreshCw size={15} />
              Clear Filters
            </button>
          </div>

          {/* Error Notification */}
          {error && (
            <div className="expenses-error" role="alert">
              <p>{error}</p>

              <button type="button" onClick={refreshExpenses}>
                <FiRefreshCw size={15} />
                Try Again
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="expenses-loading" role="status">
              <span className="expenses-spinner" />
              <p>Loading expenses...</p>
            </div>
          )}

          {/* Business Profile Required */}
          {showResults && currency === "" && (
            <div className="expenses-error" role="alert">
              <p>Please complete your business profile first.</p>

              <button type="button" onClick={() => navigate("/business-setup")}>
                Complete Profile
              </button>
            </div>
          )}

          {/* Expense Table */}
          {showResults && hasExpenses && (
            <>
              <div className="expenses-result-info">
                {pagination.totalItems} expenses found
              </div>

              <ExpenseTable expenses={expenses} onView={handleView} />

              <ExpensePagination
                pagination={pagination}
                onPageChange={setPage}
                loading={loading}
              />
            </>
          )}

          {/* Empty State */}
          {showResults && hasExpenses === false && (
            <div className="expenses-empty">
              <div className="expenses-empty-icon">
                <FiFileText size={38} />
              </div>

              <h2>{emptyTitle}</h2>
              <p>{emptyMessage}</p>

              {hasFilters ? (
                <button
                  type="button"
                  className="expenses-clear-btn"
                  onClick={handleClearFilters}
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  type="button"
                  className="expenses-add-btn"
                  onClick={handleAdd}
                  disabled={disableAdd}
                >
                  <FiPlus size={18} />
                  Add Expense
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Expense Details Modal */}
      <ExpenseDetailsModal
        show={selectedExpense !== null}
        expense={selectedExpense}
        onClose={handleCloseDetails}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />

      {/* Add and Update Expense Form */}
      {formSession && (
        <ExpenseForm
          key={formSession.expense?._id ?? "new"}
          show={confirmation === null}
          expense={formSession.expense}
          currency={currency}
          saving={saving}
          error={formError}
          onClose={handleCloseForm}
          onSubmit={handleFormSubmit}
        />
      )}

      {/* Update and Delete Confirmation */}
      <ExpenseConfirmModal
        show={confirmation !== null}
        action={confirmation?.action}
        saving={saving}
        error={confirmError}
        onClose={handleCancelConfirmation}
        onConfirm={handleConfirmAction}
      />
    </>
  );
}

export default ExpensesPage;
