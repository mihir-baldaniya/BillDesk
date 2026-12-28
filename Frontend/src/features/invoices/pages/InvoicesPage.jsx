// Imports
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { FiPlus, FiSearch, FiFileText } from "react-icons/fi";

// Components
import InvoiceTable from "../components/InvoiceTable";

// Invoice APIs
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
  const { token } = useOutletContext();

  // Invoice States
  const [invoices, setInvoices] = useState([]);
  const [setupComplete, setSetupComplete] = useState(false);
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalInvoices, setTotalInvoices] = useState(0);

  // Page States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [deleting, setDeleting] = useState("");

  // Check First-Time Invoice Setup
  useEffect(() => {
    let active = true;

    async function checkSetup() {
      try {
        const result = await getInvoicePreferences(token);

        if (active === false) return;

        if (result.data.invoiceSetupCompleted === false) {
          navigate("/invoices/setup", { replace: true });
          return;
        }

        setSetupComplete(true);
      } catch (error) {
        if (active === false) return;

        if (error.response?.status === 404) {
          navigate("/business-profile", { replace: true });
          return;
        }

        setError(
          error.response?.data?.message ??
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

  // Get Invoices
  useEffect(() => {
    if (setupComplete === false) return;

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

        if (active === false) return;

        // Save Invoices and Pagination
        setInvoices(result.data);
        setTotalPages(result.pagination.totalPages);
        setTotalInvoices(result.pagination.totalInvoices);
      } catch (error) {
        if (active === false) return;

        setError(
          error.response?.data?.message ??
            "Unable to load invoices",
        );
      } finally {
        if (active) setLoading(false);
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
    setPage(1);
    setSearchQuery(search.trim());
  }

  // Filter Invoices by Status
  function handleStatus(value) {
    setPage(1);
    setStatus(value);
  }

  // Delete Draft Invoice
  async function handleDelete(id) {
    if (deleting !== "") return;

    const confirmed = window.confirm("Delete this draft invoice?");

    if (confirmed === false) return;

    setDeleting(id);
    setError("");

    try {
      await deleteInvoice(id, token);

      // Return to Previous Page if Required
      if (invoices.length === 1) {
        if (page > 1) {
          setPage(page - 1);
          return;
        }
      }

      setRefresh((value) => value + 1);
    } catch (error) {
      setError(
        error.response?.data?.message ??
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

  return (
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
          disabled={setupComplete === false}
          onClick={() => navigate("/invoices/new")}
        >
          <FiPlus />
          New Invoice
        </button>
      </header>

      {/* Invoice Summary */}
      <div className="invoices-summary">
        <div className="invoices-summary-card">
          <FiFileText />
          <span>Matching Invoices</span>
          <strong>{totalInvoices}</strong>
        </div>

        <div className="invoices-summary-card">
          <FiFileText />
          <span>Drafts on This Page</span>
          <strong>{draftCount}</strong>
        </div>

        <div className="invoices-summary-card">
          <FiFileText />
          <span>Issued on This Page</span>
          <strong>{issuedCount}</strong>
        </div>
      </div>

      {/* Invoice Controls */}
      <section className="invoices-list-section">
        {/* Search Invoices */}
        <form className="invoices-search" onSubmit={handleSearch}>
          <FiSearch />

          <input
            type="search"
            placeholder="Search invoice or client..."
            aria-label="Search invoices"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <button type="submit">Search</button>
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
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Error Message */}
        {error ? (
          <p className="invoices-page-error" role="alert">
            {error}
          </p>
        ) : null}

        {/* Invoice List */}
        {loading ? (
          <div className="invoices-page-state">
            Loading invoices...
          </div>
        ) : invoices.length === 0 ? (
          <div className="invoices-page-state">
            <FiFileText size={42} />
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
        {totalPages > 1 ? (
          <div className="invoices-pagination">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}

export default InvoicesPage;