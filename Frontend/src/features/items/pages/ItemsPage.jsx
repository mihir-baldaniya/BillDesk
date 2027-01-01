// Imports
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Dropdown } from "react-bootstrap";
import {
  FiChevronDown,
  FiCheck,
  FiPlus,
  FiSearch,
  FiPackage,
  FiRefreshCw,
  FiCheckCircle,
  FiX,
} from "react-icons/fi";
// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Components
import ItemTable from "../components/ItemTable";
import ItemForm from "../components/ItemForm";
import ItemConfirmModal from "../components/ItemConfirmModal";
import ItemPagination from "../components/ItemPagination";
// API Services
import {
  getItemOptions,
  getAllItems,
  createItem,
  updateItem,
  deleteItem,
} from "../services/itemApi";
// Styles
import "../styles/ItemsPage.css";
// Pagination Configuration
const PAGE_LIMIT_KEY =
  import.meta.env.VITE_PAGE_LIMIT_KEY || "bq-items-page-limit";
const PAGE_LIMITS = [5, 10, 15];
const DEFAULT_PAGE_LIMIT = 10;
function ItemsPage() {
  // Authentication Context
  const { token } = useOutletContext();
  // Original Business Currency
  const { defaultCurrency: currency } = useCurrency();
  // Restore Saved Page Limit
  const savedLimit = Number(localStorage.getItem(PAGE_LIMIT_KEY));
  const defaultLimit = PAGE_LIMITS.includes(savedLimit)
    ? savedLimit
    : DEFAULT_PAGE_LIMIT;
  // Items and Business Settings
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState(null);
  // Search and Pagination
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(defaultLimit);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: defaultLimit,
    totalItems: 0,
    totalPages: 1,
  });
  // Request and Notification States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [optionsRefresh, setOptionsRefresh] = useState(0);
  // Modal States
  const [formSession, setFormSession] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const canEditItems = Boolean(
    options && currency && !optionsError && !saving,
  );
  // Load Item Options
  useEffect(() => {
    if (!token) return;
    let active = true;
    setOptions(null);
    setOptionsError("");
    async function loadOptions() {
      try {
        const response = await getItemOptions(token);
        if (!active) return;
        if (!response.data.status || !response.data.data) {
          throw new Error(
            response.data.message || "Unable to load item settings",
          );
        }
        setOptions(response.data.data);
      } catch (error) {
        if (!active) return;
        setOptionsError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load item settings",
        );
      }
    }
    loadOptions();
    return () => {
      active = false;
    };
  }, [token, optionsRefresh]);
  // Fetch Items with Search and Pagination
  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    setError("");
    const timer = setTimeout(async () => {
      try {
        const response = await getAllItems(
          token,
          page,
          limit,
          search,
        );
        if (!active) return;
        if (!response.data.status) {
          throw new Error(
            response.data.message || "Unable to load items",
          );
        }
        setItems(response.data.data || []);
        setPagination(response.data.pagination);
        setPage(response.data.pagination.currentPage);
      } catch (error) {
        if (!active) return;
        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load items",
        );
      } finally {
        if (active) setLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [token, page, limit, search, refresh]);
  // Search Items
  function handleSearch(event) {
    setSearch(event.target.value);
    setPage(1);
  }
  // Change Page Limit
  function handleLimitChange(value) {
    const selectedLimit = Number(value);
    if (!PAGE_LIMITS.includes(selectedLimit)) return;
    setLimit(selectedLimit);
    setPage(1);
    localStorage.setItem(PAGE_LIMIT_KEY, String(selectedLimit));
  }
  // Reload Items
  function refreshItems() {
    setRefresh((previous) => previous + 1);
  }
  // Open Add Item Form
  function handleAdd() {
    if (!canEditItems) return;
    setFormError("");
    setMessage("");
    setFormSession({ item: null });
  }
  // Open Update Item Form
  function handleUpdate(item) {
    if (!canEditItems) return;
    setFormError("");
    setMessage("");
    setFormSession({ item });
  }
  // Close Item Form
  function handleCloseForm() {
    if (saving) return;
    setFormSession(null);
    setFormError("");
  }
  // Open Delete Confirmation
  function handleDelete(item) {
    if (saving) return;
    setMessage("");
    setConfirmError("");
    setConfirmation({
      action: "delete",
      item,
    });
  }
  // Create Item or Prepare Update
  async function handleFormSubmit(formData) {
    if (saving || !formSession || !currency) return;
    setFormError("");
    if (formSession.item) {
      setConfirmError("");
      setConfirmation({
        action: "update",
        item: formSession.item,
        formData,
      });
      return;
    }
    setSaving(true);
    try {
      const response = await createItem(token, formData);
      if (!response.data.status) {
        throw new Error(
          response.data.message || "Unable to create item",
        );
      }
      setMessage(
        response.data.message || "Item created successfully",
      );
      setFormSession(null);
      setSearch("");
      setPage(1);
      refreshItems();
    } catch (error) {
      setFormError(
        error.response?.data?.message ||
          error.message ||
          "Unable to create item",
      );
    } finally {
      setSaving(false);
    }
  }
  // Cancel Confirmation
  function handleCancelConfirmation() {
    if (saving) return;
    setConfirmation(null);
    setConfirmError("");
  }
  // Execute Confirmed Update or Delete
  async function handleConfirmAction() {
    if (!confirmation || saving) return;
    if (confirmation.action === "update" && !currency) return;
    setSaving(true);
    setConfirmError("");
    try {
      const response =
        confirmation.action === "update"
          ? await updateItem(
              token,
              confirmation.item._id,
              confirmation.formData,
            )
          : await deleteItem(token, confirmation.item._id);
      if (!response.data.status) {
        throw new Error(
          response.data.message || "Unable to complete action",
        );
      }
      setMessage(
        response.data.message || "Action completed successfully",
      );
      setConfirmation(null);
      setFormSession(null);
      refreshItems();
    } catch (error) {
      setConfirmError(
        error.response?.data?.message ||
          error.message ||
          "Unable to complete action",
      );
    } finally {
      setSaving(false);
    }
  }
  // Frontend UI
  return (
    <>
      <main className="items-page">
        <div className="items-container">
          {/* Page Header */}
          <div className="items-header">
            <div className="items-heading">
              <h1>Products & Services</h1>
              <p>Manage your products and services.</p>
            </div>
            <button
              type="button"
              className="items-add-btn"
              onClick={handleAdd}
              disabled={!canEditItems}
            >
              <FiPlus size={20} aria-hidden="true" />
              Add Item
            </button>
          </div>
          {/* Search and Pagination Controls */}
          <div className="items-toolbar">
            <div className="items-search">
              <FiSearch size={16} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={handleSearch}
                placeholder="Search by name or price..."
                aria-label="Search items"
              />
            </div>
            {/* Rows Per Page */}
            <div className="items-page-limit">
              <span className="items-page-limit-label">
                Rows per page
              </span>
              <Dropdown align="end" onSelect={handleLimitChange}>
                <Dropdown.Toggle
                  id="itemPageLimit"
                  className="items-limit-toggle"
                  aria-label={`Rows per page: ${limit}`}
                >
                  {limit}
                  <FiChevronDown size={16} aria-hidden="true" />
                </Dropdown.Toggle>
                <Dropdown.Menu className="items-limit-menu">
                  {PAGE_LIMITS.map((value) => (
                    <Dropdown.Item
                      key={value}
                      eventKey={String(value)}
                      active={limit === value}
                      className="items-limit-option"
                    >
                      <span>{value}</span>
                      {limit === value && (
                        <FiCheck size={15} aria-hidden="true" />
                      )}
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </div>
          {/* Success Notification */}
          {message && (
            <div className="items-success" role="status">
              <FiCheckCircle aria-hidden="true" />
              <span>{message}</span>
              <button
                type="button"
                className="items-notice-close"
                onClick={() => setMessage("")}
                aria-label="Close notification"
              >
                <FiX aria-hidden="true" />
              </button>
            </div>
          )}
          {/* Currency Information */}
          {!currency && (
            <div className="items-error" role="status">
              <p>
                Business currency is currently unavailable.
              </p>
            </div>
          )}
          {/* Settings Error */}
          {optionsError && (
            <div className="items-error" role="alert">
              <p>{optionsError}</p>
              <button
                type="button"
                onClick={() =>
                  setOptionsRefresh((previous) => previous + 1)
                }
              >
                Try Again
              </button>
            </div>
          )}
          {/* Items Loading Error */}
          {error && (
            <div className="items-error" role="alert">
              <p>{error}</p>
              <button type="button" onClick={refreshItems}>
                <FiRefreshCw size={15} aria-hidden="true" />
                Try Again
              </button>
            </div>
          )}
          {/* Loading State */}
          {loading && (
            <div className="items-loading" role="status">
              <span className="items-spinner" />
              <p>Loading items...</p>
            </div>
          )}
          {/* Products and Services Table */}
          {!loading && !error && currency && items.length > 0 && (
            <>
              <div className="items-result-info">
                {pagination.totalItems} items found
              </div>
              <ItemTable
                items={items}
                currency={currency}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            </>
          )}
          {/* Empty Items State */}
          {!loading && !error && items.length === 0 && (
            <div className="items-empty">
              <div className="items-empty-icon">
                <FiPackage size={48} aria-hidden="true" />
              </div>
              <h2>
                {search.trim()
                  ? "No matching items found"
                  : "No products yet"}
              </h2>
              <p>
                {search.trim()
                  ? "Try searching with a different name or price."
                  : "Add products and services to use in your invoices."}
              </p>
              {!search.trim() && (
                <button
                  type="button"
                  className="items-add-btn"
                  onClick={handleAdd}
                  disabled={!canEditItems}
                >
                  <FiPlus size={18} aria-hidden="true" />
                  Add Item
                </button>
              )}
            </div>
          )}
          {/* Table Pagination */}
          {!error && currency && (
            <ItemPagination
              pagination={pagination}
              onPageChange={setPage}
              loading={loading}
            />
          )}
        </div>
      </main>
      {/* Add and Update Item Form */}
      {formSession && options && currency && (
        <ItemForm
          show={!confirmation}
          item={formSession.item}
          options={options}
          currency={formSession.item?.currency || currency}
          saving={saving}
          error={formError}
          onClose={handleCloseForm}
          onSubmit={handleFormSubmit}
        />
      )}
      {/* Update and Delete Confirmation Modal */}
      <ItemConfirmModal
        show={Boolean(confirmation)}
        action={confirmation?.action}
        saving={saving}
        error={confirmError}
        onClose={handleCancelConfirmation}
        onConfirm={handleConfirmAction}
      />
    </>
  );
}
export default ItemsPage;