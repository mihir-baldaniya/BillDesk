import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Dropdown } from "react-bootstrap";
import { FiChevronDown, FiCheck } from "react-icons/fi";
import {
  FiPlus,
  FiSearch,
  FiPackage,
  FiRefreshCw,
  FiCheckCircle,
  FiX,
} from "react-icons/fi";
import axios from "axios";
import "../styles/ItemsPage.css";

import ItemTable from "../components/ItemTable";
import ItemForm from "../components/ItemForm";
import ItemDetailsModal from "../components/ItemDetailsModal";
import ItemConfirmModal from "../components/ItemConfirmModal";
import ItemPagination from "../components/ItemPagination";

import {
  getItemOptions,
  getAllItems,
  createItem,
  updateItem,
  deleteItem,
} from "../services/itemApi"; // API Import

// Environment Variables and Pagination Configuration
const API_URL = import.meta.env.VITE_API_URL;
const PAGE_LIMIT_KEY = import.meta.env.PAGE_LIMIT_KEY;
const PAGE_LIMITS = [5, 10, 15];
const DEFAULT_PAGE_LIMIT = 10;

function ItemsPage() {
  // Authentication Context
  const { token } = useOutletContext();

  // Restore Saved Page Limit
  const savedLimit = Number(localStorage.getItem(PAGE_LIMIT_KEY));

  const defaultLimit = PAGE_LIMITS.includes(savedLimit)
    ? savedLimit
    : DEFAULT_PAGE_LIMIT;

  // Items and Business Settings
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState(null);
  const [currency, setCurrency] = useState("INR");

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

  // Loading and Notification State
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Form and Confirmation Modal State
  const [formSession, setFormSession] = useState(null);
  const [confirmation, setConfirmation] = useState(null);

  // Load Item Options and Business Currency
  useEffect(() => {
    let active = true;

    setOptionsError("");

    Promise.all([
      getItemOptions(token),

      axios.get(`${API_URL}/details/status`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
    ])
      .then(([optionsResponse, detailsResponse]) => {
        if (!active) return;

        setOptions(optionsResponse.data.data);

        setCurrency(detailsResponse.data.data.defaultCurrency || "INR");
      })
      .catch((error) => {
        if (active) {
          setOptionsError(
            error.response?.data?.message || "Unable to load item settings",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  // Fetch Items with Search and Pagination
  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    const timer = setTimeout(() => {
      getAllItems(token, page, limit, search)
        .then((response) => {
          if (!active) return;

          setItems(response.data.data);
          setPagination(response.data.pagination);
          setPage(response.data.pagination.currentPage);
        })
        .catch((error) => {
          if (active) {
            setError(error.response?.data?.message || "Unable to load items");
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
  }, [token, page, limit, search, refresh]);

  // Search Items by Name or Price
  function handleSearch(event) {
    setSearch(event.target.value);
    setPage(1);
  }
  // Change Page Limit
  function handleLimitChange(value) {
    const selectedLimit = Number(value);

    setLimit(selectedLimit);
    setPage(1);

    localStorage.setItem(PAGE_LIMIT_KEY, String(selectedLimit));
  }
  // Reload Items After Database Changes
  function refreshItems() {
    setRefresh((previous) => previous + 1);
  }

  // Open Add Item Form
  function handleAdd() {
    setFormError("");
    setMessage("");

    setFormSession({
      item: null,
    });
  }

  // Open Update Item Form
  function handleUpdate(item) {
    setFormError("");
    setMessage("");

    setFormSession({
      item: item,
    });
  }

  // Close Item Form
  function handleCloseForm() {
    if (!saving) {
      setFormSession(null);
      setFormError("");
    }
  }

  // Open Delete Confirmation Modal
  function handleDelete(item) {
    setMessage("");
    setConfirmError("");

    setConfirmation({
      action: "delete",
      item: item,
    });
  }

  // Create Item or Prepare Update Confirmation
  function handleFormSubmit(formData) {
    if (saving) return;

    setFormError("");

    if (formSession.item) {
      setConfirmError("");

      setConfirmation({
        action: "update",
        item: formSession.item,
        formData: formData,
      });
    } else {
      setSaving(true);

      createItem(token, formData)
        .then((response) => {
          setMessage(response.data.message);
          setFormSession(null);
          setSearch("");
          setPage(1);

          refreshItems();
        })
        .catch((error) => {
          setFormError(
            error.response?.data?.message || "Unable to create item",
          );
        })
        .finally(() => {
          setSaving(false);
        });
    }
  }

  // Cancel Update or Delete Confirmation
  function handleCancelConfirmation() {
    if (!saving) {
      setConfirmation(null);
      setConfirmError("");
    }
  }

  // Execute Confirmed Update or Delete
  function handleConfirmAction() {
    if (!confirmation || saving) return;

    setSaving(true);
    setConfirmError("");

    let request;

    if (confirmation.action === "update") {
      request = updateItem(token, confirmation.item._id, confirmation.formData);
    } else {
      request = deleteItem(token, confirmation.item._id);
    }

    request
      .then((response) => {
        setMessage(response.data.message);
        setConfirmation(null);
        setFormSession(null);

        refreshItems();
      })
      .catch((error) => {
        setConfirmError(
          error.response?.data?.message || "Unable to complete action",
        );
      })
      .finally(() => {
        setSaving(false);
      });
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
              disabled={!options || Boolean(optionsError)}
            >
              <FiPlus size={20} />
              Add Item
            </button>
          </div>

          {/* Search and Page Limit Selector */}
          <div className="items-toolbar">
            <div className="items-search">
              <FiSearch size={16} />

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
              <span className="items-page-limit-label">Rows per page</span>

              <Dropdown align="end" onSelect={handleLimitChange}>
                <Dropdown.Toggle
                  id="itemPageLimit"
                  className="items-limit-toggle"
                  aria-label={`Rows per page: ${limit}`}
                >
                  {limit}
                  <FiChevronDown size={16} />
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
                      {limit === value && <FiCheck size={15} />}
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </div>

          {/* Success Notification */}
          {message && (
            <div className="items-success" role="status">
              <FiCheckCircle />

              <span>{message}</span>

              <button
                type="button"
                className="items-notice-close"
                onClick={() => setMessage("")}
                aria-label="Close notification"
              >
                <FiX />
              </button>
            </div>
          )}

          {/* Settings Error */}
          {optionsError && (
            <div className="items-error" role="alert">
              <p>{optionsError}</p>

              <button type="button" onClick={() => window.location.reload()}>
                Try Again
              </button>
            </div>
          )}

          {/* Items Loading Error */}
          {error && (
            <div className="items-error" role="alert">
              <p>{error}</p>

              <button type="button" onClick={refreshItems}>
                <FiRefreshCw size={15} />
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
          {!loading && !error && items.length > 0 && (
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
                <FiPackage size={48} />
              </div>

              <h2>
                {search.trim() ? "No matching items found" : "No products yet"}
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
                  disabled={!options || Boolean(optionsError)}
                >
                  <FiPlus size={18} />
                  Add Item
                </button>
              )}
            </div>
          )}

          {/* Table Pagination */}
          {!error && (
            <ItemPagination
              pagination={pagination}
              onPageChange={setPage}
              loading={loading}
            />
          )}
        </div>
      </main>

      {/* Add and Update Item Form */}
      {formSession && options && (
        <ItemForm
          show={!confirmation}
          item={formSession.item}
          options={options}
          currency={currency}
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
