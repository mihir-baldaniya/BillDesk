import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Dropdown } from "react-bootstrap";

import {
  FiPlus,
  FiSearch,
  FiUsers,
  FiRefreshCw,
  FiCheckCircle,
  FiX,
  FiChevronDown,
  FiCheck,
} from "react-icons/fi";

import ClientTable from "../components/ClientTable";
import ClientForm from "../components/ClientForm";
import ClientDetailsModal from "../components/ClientDetailsModal";
import ClientConfirmModal from "../components/ClientConfirmModal";
import ClientPagination from "../components/ClientPagination";

import {
  getAllClients,
  createClient,
  updateClient,
  deleteClient,
} from "../services/clientApi";

import "../styles/ClientsPage.css";
// Pagination Configuration
const PAGE_LIMITS = [5, 10, 15];
const LIMIT_KEY = "billquickClientPageLimit";

function ClientsPage() {
  const { token } = useOutletContext();

  const savedLimit = Number(localStorage.getItem(LIMIT_KEY));
  const defaultLimit = PAGE_LIMITS.includes(savedLimit) ? savedLimit : 10;

  // Client and Pagination States
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(defaultLimit);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: defaultLimit,
    totalItems: 0,
    totalPages: 1,
  });

  // Loading and Notification States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Form and Modal States
  const [selectedClient, setSelectedClient] = useState(null);
  const [formSession, setFormSession] = useState(null);
  const [confirmation, setConfirmation] = useState(null);

  // Fetch Clients with Search and Pagination
  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    const timer = setTimeout(() => {
      getAllClients(token, page, limit, search)
        .then((response) => {
          if (active) {
            setClients(response.data.data);
            setPagination(response.data.pagination);
            setPage(response.data.pagination.currentPage);
          }
        })
        .catch((error) => {
          if (active) {
            setError(
              error.response?.data?.message || "Unable to load clients",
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
  }, [token, page, limit, search, refresh]);

  // Search Clients
  function handleSearch(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  // Change Rows Per Page
  function handleLimitChange(value) {
    setLimit(value);
    setPage(1);

    localStorage.setItem(LIMIT_KEY, String(value));
  }

  // Refresh Client List
  function refreshClients() {
    setRefresh((previous) => previous + 1);
  }

  // Open Client Details
  function handleView(client) {
    setSelectedClient(client);
  }

  function handleCloseDetails() {
    setSelectedClient(null);
  }

  // Open Add Client Form
  function handleAdd() {
    setSelectedClient(null);
    setFormError("");
    setMessage("");

    setFormSession({
      client: null,
    });
  }

  // Open Update Client Form
  function handleUpdate(client) {
    setSelectedClient(null);
    setFormError("");
    setMessage("");

    setFormSession({
      client: client,
    });
  }

  // Close Client Form
  function handleCloseForm() {
    if (!saving) {
      setFormSession(null);
      setFormError("");
    }
  }

  // Open Delete Confirmation
  function handleDelete(client) {
    setSelectedClient(null);
    setMessage("");
    setConfirmError("");

    setConfirmation({
      action: "delete",
      client: client,
    });
  }

  // Create Client or Prepare Update
  function handleFormSubmit(formData) {
    if (saving) return;

    setFormError("");

    if (formSession.client) {
      setConfirmError("");

      setConfirmation({
        action: "update",
        client: formSession.client,
        formData: formData,
      });
    } else {
      setSaving(true);

      createClient(token, formData)
        .then((response) => {
          setMessage(response.data.message);
          setFormSession(null);
          setSearch("");
          setPage(1);

          refreshClients();
        })
        .catch((error) => {
          setFormError(
            error.response?.data?.message || "Unable to add client",
          );
        })
        .finally(() => {
          setSaving(false);
        });
    }
  }

  // Cancel Confirmation
  function handleCancelConfirmation() {
    if (!saving) {
      setConfirmation(null);
      setConfirmError("");
    }
  }

  // Confirm Update or Delete
  function handleConfirmAction() {
    if (!confirmation || saving) return;

    setSaving(true);
    setConfirmError("");

    let request;

    if (confirmation.action === "update") {
      request = updateClient(
        token,
        confirmation.client._id,
        confirmation.formData,
      );
    } else {
      request = deleteClient(token, confirmation.client._id);
    }

    request
      .then((response) => {
        setMessage(response.data.message);
        setConfirmation(null);
        setFormSession(null);

        refreshClients();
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

  return (
    <>
      <main className="clients-page">
        <div className="clients-container">

          {/* Page Header */}
          <div className="clients-header">
            <div className="clients-heading">
              <h1>Clients</h1>
              <p>Manage your clients and business relationships.</p>
            </div>

            <button
              type="button"
              className="clients-add-btn"
              onClick={handleAdd}
            >
              <FiPlus size={19} />
              Add Client
            </button>
          </div>

          {/* Search and Page Limit */}
          <div className="clients-toolbar">
            <div className="clients-search">
              <FiSearch size={16} />

              <input
                type="search"
                value={search}
                onChange={handleSearch}
                placeholder="Search by name, phone or business..."
                aria-label="Search clients"
              />
            </div>

            <div className="clients-page-limit">
              <span>Rows per page</span>

              <Dropdown align="end">
                <Dropdown.Toggle
                  className="clients-limit-toggle"
                  aria-label="Rows per page"
                >
                  {limit}
                  <FiChevronDown size={16} />
                </Dropdown.Toggle>

                <Dropdown.Menu className="clients-limit-menu">
                  {PAGE_LIMITS.map((value) => (
                    <Dropdown.Item
                      key={value}
                      active={limit === value}
                      className="clients-limit-option"
                      onClick={() => handleLimitChange(value)}
                    >
                      {value}

                      {limit === value && <FiCheck size={14} />}
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </div>

          {/* Success Notification */}
          {message && (
            <div className="clients-success" role="status">
              <FiCheckCircle size={19} />

              <span>{message}</span>

              <button
                type="button"
                className="clients-notice-close"
                onClick={() => setMessage("")}
                aria-label="Close notification"
              >
                <FiX size={17} />
              </button>
            </div>
          )}

          {/* Error Notification */}
          {error && (
            <div className="clients-error" role="alert">
              <p>{error}</p>

              <button type="button" onClick={refreshClients}>
                <FiRefreshCw size={15} />
                Try Again
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="clients-loading" role="status">
              <span className="clients-spinner" />
              <p>Loading clients...</p>
            </div>
          )}

          {/* Client Table */}
          {!loading && !error && clients.length > 0 && (
            <>
              <div className="clients-result-info">
                {pagination.totalItems} clients found
              </div>

              <ClientTable
                clients={clients}
                onView={handleView}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            </>
          )}

          {/* Empty State */}
          {!loading && !error && clients.length === 0 && (
            <div className="clients-empty">
              <div className="clients-empty-icon">
                <FiUsers size={42} />
              </div>

              <h2>
                {search.trim()
                  ? "No matching clients found"
                  : "No clients yet"}
              </h2>

              <p>
                {search.trim()
                  ? "Try searching with different client information."
                  : "Add clients to quickly fill client details on invoices."}
              </p>

              {!search.trim() && (
                <button
                  type="button"
                  className="clients-add-btn"
                  onClick={handleAdd}
                >
                  <FiPlus size={18} />
                  Add Client
                </button>
              )}
            </div>
          )}

          {/* Pagination */}
          {!error && pagination.totalItems > 0 && (
            <ClientPagination
              pagination={pagination}
              onPageChange={setPage}
              loading={loading}
            />
          )}
        </div>
      </main>

      {/* Client Details Modal */}
      <ClientDetailsModal
        show={Boolean(selectedClient)}
        client={selectedClient}
        onClose={handleCloseDetails}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />

      {/* Add and Update Client Form */}
      {formSession && (
        <ClientForm
          show={!confirmation}
          client={formSession.client}
          saving={saving}
          error={formError}
          onClose={handleCloseForm}
          onSubmit={handleFormSubmit}
        />
      )}

      {/* Update and Delete Confirmation */}
      <ClientConfirmModal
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

export default ClientsPage;