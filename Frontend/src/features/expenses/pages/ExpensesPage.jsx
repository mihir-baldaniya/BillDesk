// Imports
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
  FiBarChart2,
  FiX,
} from "react-icons/fi";

// Components
import ExpenseSummary from "../components/ExpenseSummary";
import ExpenseTable from "../components/ExpenseTable";
import ExpenseForm from "../components/ExpenseForm";
import ExpenseDetailsModal from "../components/ExpenseDetailsModal";
import ExpenseConfirmModal from "../components/ExpenseConfirmModal";
import ExpensePagination from "../components/ExpensePagination";

// Expense Options
import {
  expenseCategories,
  expensePaymentMethods,
} from "../constants/expenseOptions";

// APIs
import {
  getAllExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../services/expenseApi";

// Styles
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
  const [paymentMethod, setPaymentMethod] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 1,
  });

  // Page States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Modal States
  const [formSession, setFormSession] = useState(null);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [confirmation, setConfirmation] = useState(null);

  // Load Expenses
  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    async function loadExpenses() {
      try {
        const response = await getAllExpenses(
          token,
          page,
          limit,
          search,
          category,
          startDate,
          endDate,
          paymentMethod,
        );

        if (!active) return;

        setExpenses(response.data.data);
        setSummary(response.data.summary);
        setCurrency(response.data.currency);
        setPagination(response.data.pagination);
        setPage(response.data.pagination.currentPage);
      } catch (error) {
        if (!active) return;

        setError(
          error.response?.data?.message ??
          "Unable to load expenses",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(loadExpenses, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    token,
    page,
    limit,
    search,
    category,
    paymentMethod,
    startDate,
    endDate,
    refresh,
  ]);

  // Refresh Expenses
  function refreshExpenses() {
    setRefresh((previous) => previous + 1);
  }

  // Search Expenses
  function handleSearch(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  // Filter by Category
  function handleCategoryChange(event) {
    setCategory(event.target.value);
    setPage(1);
  }

  // Filter by Payment Method
  function handlePaymentMethodChange(event) {
    setPaymentMethod(event.target.value);
    setPage(1);
  }

  // Date Filters
  function handleStartDateChange(event) {
    setStartDate(event.target.value);
    setPage(1);
  }

  function handleEndDateChange(event) {
    setEndDate(event.target.value);
    setPage(1);
  }

  // Clear Filters
  function handleClearFilters() {
    setSearch("");
    setCategory("");
    setPaymentMethod("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  // Change Rows Per Page
  function handleLimitChange(value) {
    setLimit(value);
    setPage(1);
  }

  // Open Add Expense Form
  function handleAdd() {
    setFormError("");
    setMessage("");

    setFormSession({
      expense: null,
    });
  }

  // View Expense
  function handleView(expense) {
    setSelectedExpense(expense);
  }

  function handleCloseDetails() {
    setSelectedExpense(null);
  }

  // Edit Expense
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
    if (saving) return;

    setFormSession(null);
    setFormError("");
  }

  // Delete Confirmation
  function handleDelete(expense) {
    setSelectedExpense(null);
    setConfirmError("");
    setMessage("");

    setConfirmation({
      action: "delete",
      expense,
    });
  }

  // Save New Expense
  async function handleFormSubmit(formData) {
    if (saving) return;
    if (formSession === null) return;

    setFormError("");

    if (formSession.expense !== null) {
      setConfirmError("");

      setConfirmation({
        action: "update",
        expense: formSession.expense,
        formData,
      });

      return;
    }

    setSaving(true);

    try {
      const response = await createExpense(token, formData);

      setMessage(response.data.message);
      setFormSession(null);

      handleClearFilters();
      refreshExpenses();
    } catch (error) {
      setFormError(
        error.response?.data?.message ??
        "Unable to add expense",
      );
    } finally {
      setSaving(false);
    }
  }

  // Cancel Confirmation
  function handleCancelConfirmation() {
    if (saving) return;

    if (confirmation?.action === "delete") {
      setSelectedExpense(confirmation.expense);
    }

    setConfirmation(null);
    setConfirmError("");
  }

  // Confirm Update or Delete
  async function handleConfirmAction() {
    if (saving) return;
    if (confirmation === null) return;

    setSaving(true);
    setConfirmError("");

    try {
      let response;

      if (confirmation.action === "update") {
        response = await updateExpense(
          token,
          confirmation.expense._id,
          confirmation.formData,
        );
      } else {
        response = await deleteExpense(
          token,
          confirmation.expense._id,
        );
      }

      setMessage(response.data.message);
      setConfirmation(null);
      setFormSession(null);

      refreshExpenses();
    } catch (error) {
      setConfirmError(
        error.response?.data?.message ??
        "Unable to complete action",
      );
    } finally {
      setSaving(false);
    }
  }

  // Display States
  const hasExpenses = expenses.length > 0;

  const hasFilters = Boolean(
    search.trim() +
    category +
    paymentMethod +
    startDate +
    endDate,
  );

  const emptyTitle = hasFilters
    ? "No matching expenses found"
    : "No expenses yet";

  const emptyMessage = hasFilters
    ? "Try different search or filter options."
    : "Add expenses to track your business spending.";

  const showResults = loading === false && error === "";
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

            <div className="expenses-header-actions">
              <button
                type="button"
                className="expenses-add-btn"
                onClick={() => navigate("/reports?type=expenses")}
              >
                <FiBarChart2 size={18} />
                Expense Report
              </button>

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

          {/* Search and Page Limit */}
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
              <span id="expense-limit-label">
                Rows per page
              </span>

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

          {/* Expense Filters */}
          <div className="expenses-filters">
            <div className="expense-filter-group">
              <label htmlFor="filter-category">
                Category
              </label>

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
              <label htmlFor="filter-payment-method">
                Payment Method
              </label>

              <select
                id="filter-payment-method"
                value={paymentMethod}
                onChange={handlePaymentMethodChange}
              >
                <option value="">All Payment Methods</option>

                {expensePaymentMethods.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="expense-filter-group">
              <label htmlFor="filter-start-date">
                From Date
              </label>

              <input
                id="filter-start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={handleStartDateChange}
              />
            </div>

            <div className="expense-filter-group">
              <label htmlFor="filter-end-date">
                To Date
              </label>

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
              disabled={!hasFilters}
            >
              <FiRefreshCw size={15} />
              Clear Filters
            </button>
          </div>

          {/* Error State */}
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

              <button
                type="button"
                onClick={() => navigate("/business-setup")}
              >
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

              <ExpenseTable
                expenses={expenses}
                onView={handleView}
              />

              <ExpensePagination
                pagination={pagination}
                onPageChange={setPage}
                loading={loading}
              />
            </>
          )}

          {/* Empty State */}
          {showResults && !hasExpenses && (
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

      {/* Expense Details */}
      <ExpenseDetailsModal
        show={selectedExpense !== null}
        expense={selectedExpense}
        onClose={handleCloseDetails}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />

      {/* Expense Form */}
      {formSession && (
        <ExpenseForm
          key={formSession.expense?._id ?? "new"}
          show={confirmation === null}
          expense={formSession.expense}
          currency={
            formSession.expense
              ? formSession.expense.currency ?? ""
              : currency
          }
          saving={saving}
          error={formError}
          onClose={handleCloseForm}
          onSubmit={handleFormSubmit}
        />
      )}

      {/* Confirmation Modal */}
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