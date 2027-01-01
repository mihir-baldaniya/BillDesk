// Imports
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { FiPlus, FiSearch, FiFileText } from "react-icons/fi";
// Global Confirmation
import { useConfirm } from "../../../app/providers/ConfirmProvider";
import MessageModal from "../../../shared/components/MessageModal";
// Components
import InvoiceTable from "../components/InvoiceTable";
// API Services
import {
  getInvoicePreferences,
  getInvoices,
  deleteInvoice,
} from "../services/invoiceApi";
// Styles
import "../styles/InvoicesPage.css";
// Invoice Status Options
const statusOptions = [
  { label: "All Invoices", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Issued", value: "issued" },
  { label: "Sent", value: "sent" },
  { label: "Cancelled", value: "cancelled" },
];
function InvoicesPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { token } = useOutletContext();
  // Invoice States
  const [invoices, setInvoices] = useState([]);
  const [setupComplete, setSetupComplete] = useState(false);
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("all");
  // Pagination States
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalInvoices, setTotalInvoices] = useState(0);
  // Request States
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [deleting, setDeleting] = useState("");
  // Response Messages
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  // Check Invoice Setup
  useEffect(() => {
    let active = true;
    async function checkSetup() {
      try {
        const result = await getInvoicePreferences(token);
        if (!active) return;
        if (!result.status || !result.data) {
          throw new Error(
            result.message || "Unable to load invoice setup",
          );
        }
        if (result.data.invoiceSetupCompleted === false) {
          navigate("/invoices/setup", { replace: true });
          return;
        }
        setSetupComplete(true);
      } catch (error) {
        if (!active) return;
        if (error.response?.status === 404) {
          navigate("/business-profile", { replace: true });
          return;
        }
        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load invoice setup",
        );
        setLoading(false);
      }
    }
    checkSetup();
    return () => {
      active = false;
    };
  }, [token, navigate]);
  // Load Invoices
  useEffect(() => {
    if (!setupComplete) return;
    let active = true;
    async function loadInvoices() {
      setLoading(true);
      setError("");
      try {
        const params = {
          page,
          limit: 10,
          search: searchQuery,
        };
        if (status !== "all") {
          params.status = status;
        }
        const result = await getInvoices(params, token);
        if (!active) return;
        if (
          !result.status ||
          !Array.isArray(result.data) ||
          !result.pagination
        ) {
          throw new Error(
            result.message || "Unable to load invoices",
          );
        }
        setInvoices(result.data);
        setTotalPages(result.pagination.totalPages);
        setTotalInvoices(result.pagination.totalInvoices);
      } catch (error) {
        if (!active) return;
        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load invoices",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadInvoices();
    return () => {
      active = false;
    };
  }, [token, setupComplete, page, status, searchQuery, refresh]);
  // Search Invoices
  function handleSearch(event) {
    event.preventDefault();
    if (deleting) return;
    setPage(1);
    setSearchQuery(search.trim());
  }
  // Filter Invoice Status
  function handleStatus(value) {
    if (deleting) return;
    setPage(1);
    setStatus(value);
  }
  // Delete Draft Invoice
  async function handleDelete(id) {
    if (deleting) return;
    const invoice = invoices.find((item) => item._id === id);
    if (!invoice || invoice.status !== "draft") return;
    setDeleting(id);
    setActionError("");
    setSuccess("");
    try {
      const confirmed = await confirm({
        type: "delete",
        title: "Delete draft invoice?",
        message:
          `Are you sure you want to delete invoice ${invoice.invoiceNumber}? This action cannot be undone.`,
        confirmText: "Yes, delete",
        cancelText: "Cancel",
      });
      if (!confirmed) return;
      const result = await deleteInvoice(id, token);
      if (!result.status) {
        setActionError(
          result.message || "Unable to delete invoice",
        );
        return;
      }
      setSuccess(
        result.message || "Invoice deleted successfully",
      );
      // Refresh Invoice List
      if (invoices.length === 1 && page > 1) {
        setPage((previous) => Math.max(previous - 1, 1));
      } else {
        setRefresh((previous) => previous + 1);
      }
    } catch (error) {
      setActionError(
        error.response?.data?.message ||
          "Unable to delete invoice",
      );
    } finally {
      setDeleting("");
    }
  }
  // Current Page Summary
  const draftCount = invoices.filter(
    (invoice) => invoice.status === "draft",
  ).length;
  const issuedCount = invoices.filter(
    (invoice) => invoice.status === "issued",
  ).length;
  // Frontend UI
  return (
    <>
      <main className="invoices-page">
        {/* Page Header */}
        <header className="invoices-page-header">
          <div>
            <h1>Invoices</h1>
            <p>Create and manage your business invoices.</p>
          </div>
          <button
            type="button"
            className="invoices-create-btn"
            disabled={!setupComplete || Boolean(deleting)}
            onClick={() => navigate("/invoices/new")}
          >
            <FiPlus aria-hidden="true" />
            New Invoice
          </button>
        </header>
        {/* Invoice Summary */}
        <div className="invoices-summary">
          <div className="invoices-summary-card">
            <FiFileText aria-hidden="true" />
            <span>Matching Invoices</span>
            <strong>{totalInvoices}</strong>
          </div>
          <div className="invoices-summary-card">
            <FiFileText aria-hidden="true" />
            <span>Drafts on This Page</span>
            <strong>{draftCount}</strong>
          </div>
          <div className="invoices-summary-card">
            <FiFileText aria-hidden="true" />
            <span>Issued on This Page</span>
            <strong>{issuedCount}</strong>
          </div>
        </div>
        {/* Invoice List */}
        <section className="invoices-list-section">
          {/* Search Invoices */}
          <form
            className="invoices-search"
            onSubmit={handleSearch}
          >
            <FiSearch aria-hidden="true" />
            <input
              type="search"
              placeholder="Search invoice or client..."
              aria-label="Search invoices"
              value={search}
              disabled={Boolean(deleting)}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button
              type="submit"
              disabled={Boolean(deleting)}
            >
              Search
            </button>
          </form>
          {/* Status Filters */}
          <div className="invoices-filters">
            {statusOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={status === option.value ? "active" : ""}
                onClick={() => handleStatus(option.value)}
                aria-pressed={status === option.value}
                disabled={Boolean(deleting)}
              >
                {option.label}
              </button>
            ))}
          </div>
          {/* Loading Error */}
          {error && (
            <p className="invoices-page-error" role="alert">
              {error}
            </p>
          )}
          {/* Invoice Table */}
          {loading ? (
            <div className="invoices-page-state">
              Loading invoices...
            </div>
          ) : error ? null : invoices.length === 0 ? (
            <div className="invoices-page-state">
              <FiFileText size={42} aria-hidden="true" />
              <h3>No invoices found</h3>
              <p>Create an invoice or change your search filters.</p>
            </div>
          ) : (
            <InvoiceTable
              invoices={invoices}
              onView={(id) => navigate(`/invoices/${id}`)}
              onEdit={(id) => navigate(`/invoices/${id}/edit`)}
              onDelete={handleDelete}
              deleting={deleting}
            />
          )}
          {/* Pagination */}
          {!error && totalPages > 1 && (
            <div className="invoices-pagination">
              <button
                type="button"
                disabled={page === 1 || Boolean(deleting)}
                onClick={() => setPage((previous) => previous - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={
                  page >= totalPages || Boolean(deleting)
                }
                onClick={() => setPage((previous) => previous + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>
      </main>
      {/* Success Message */}
      <MessageModal
        show={Boolean(success)}
        type="success"
        title="Invoice deleted successfully"
        message={success}
        confirmText="Done"
        onClose={() => setSuccess("")}
      />
      {/* Error Message */}
      <MessageModal
        show={Boolean(actionError)}
        type="error"
        title="Unable to delete invoice"
        message={actionError}
        confirmText="Got it"
        onClose={() => setActionError("")}
      />
    </>
  );
}
export default InvoicesPage;