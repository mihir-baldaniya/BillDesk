// Imports
import { useState } from "react";
import { FiSearch, FiUser, FiUsers } from "react-icons/fi";

// Styles
import "../styles/InvoiceClientSelector.css";

// Default Client Information
const emptyClient = {
  clientId: null,
  name: "",
  phone: "",
  email: "",
  address: "",
  state: "",
  taxNumber: "",
  isWalkIn: false,
};

function InvoiceClientSelector({
  clients = [],
  clientInfo = emptyClient,
  allowWalkIn = false,
  onChange,
}) {
  // Search State
  const [search, setSearch] = useState("");
  const [showClients, setShowClients] = useState(false);

  const isSavedClient = Boolean(clientInfo.clientId);

  // Search Existing Clients
  const searchQuery = search.trim().toLowerCase();

  const filteredClients = clients.filter((client) => {
    const clientText = [
      client.name,
      client.phone,
      client.businessName,
    ].join(" ").toLowerCase();

    return clientText.includes(searchQuery);
  });

  // Select Existing Client
  function handleSelect(client) {
    onChange({
      clientId: client._id,
      name: client.name,
      phone: client.phone ?? "",
      email: client.email ?? "",
      address: [
        client.address,
        client.city,
        client.country,
      ].filter(Boolean).join(", "),
      state: client.state ?? "",
      taxNumber: client.gstNumber ?? "",
      isWalkIn: false,
    });

    setShowClients(false);
    setSearch("");
  }

  // Update Manual Client Information
  function handleChange(event) {
    const { name, value } = event.target;

    onChange({
      ...clientInfo,
      [name]: value,
    });
  }

  // Enter Client Manually
  function handleManual() {
    onChange({ ...emptyClient });
    setShowClients(false);
    setSearch("");
  }

  // Select Walk-In Customer
  function handleWalkIn() {
    if (allowWalkIn === false) return;

    onChange({
      ...emptyClient,
      isWalkIn: true,
    });

    setShowClients(false);
    setSearch("");
  }

  return (
    <section className="invoice-client-section">
      {/* Section Header */}
      <div className="invoice-client-header">
        <h3>Bill To</h3>

        <button
          type="button"
          className="invoice-client-select-btn"
          onClick={() => setShowClients(!showClients)}
          aria-expanded={showClients}
        >
          <FiUsers />
          Choose Client
        </button>
      </div>

      {/* Existing Client Selection */}
      {showClients ? (
        <div className="invoice-client-picker">
          <div className="invoice-client-search">
            <FiSearch />
            <input
              type="search"
              placeholder="Search name, phone or business..."
              aria-label="Search clients"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="invoice-client-list">
            {filteredClients.length === 0 ? (
              <p className="invoice-client-empty">
                No clients found
              </p>
            ) : (
              filteredClients.map((client) => (
                <button
                  type="button"
                  key={client._id}
                  className="invoice-client-list-item"
                  onClick={() => handleSelect(client)}
                >
                  <span className="invoice-client-avatar">
                    {client.name.charAt(0).toUpperCase()}
                  </span>

                  <span className="invoice-client-list-info">
                    <strong>{client.name}</strong>
                    <small>{client.phone}</small>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* Customer Type */}
      <div className="invoice-client-types">
        <button
          type="button"
          className={
            clientInfo.isWalkIn === false ? "selected" : ""
          }
          onClick={
            clientInfo.isWalkIn ? handleManual : undefined
          }
        >
          <FiUser />
          Customer
        </button>

        {allowWalkIn ? (
          <button
            type="button"
            className={clientInfo.isWalkIn ? "selected" : ""}
            onClick={handleWalkIn}
          >
            Walk-in Customer
          </button>
        ) : null}
      </div>

      {/* Walk-In Customer */}
      {clientInfo.isWalkIn ? (
        <div className="invoice-client-walkin">
          <FiUser size={25} />
          <div>
            <strong>Walk-in Customer</strong>
            <p>No customer information required.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Saved Client Information */}
          {isSavedClient ? (
            <div className="invoice-client-selected">
              <span>Saved client selected</span>

              <button
                type="button"
                onClick={handleManual}
              >
                Enter Manually
              </button>
            </div>
          ) : null}

          {/* Client Name */}
          <label className="invoice-client-field">
            <span>Customer Name</span>
            <input
              type="text"
              name="name"
              placeholder="Enter customer name"
              value={clientInfo.name}
              onChange={handleChange}
              readOnly={isSavedClient}
            />
          </label>

          {/* Contact Information */}
          <div className="invoice-client-grid">
            <label className="invoice-client-field">
              <span>Phone Number</span>
              <input
                type="tel"
                name="phone"
                placeholder="Enter mobile number"
                value={clientInfo.phone}
                onChange={handleChange}
                readOnly={isSavedClient}
              />
            </label>

            <label className="invoice-client-field">
              <span>Email Address</span>
              <input
                type="email"
                name="email"
                placeholder="Enter email address"
                value={clientInfo.email}
                onChange={handleChange}
                readOnly={isSavedClient}
              />
            </label>
          </div>

          {/* Billing Address */}
          <label className="invoice-client-field">
            <span>Billing Address</span>
            <textarea
              name="address"
              placeholder="Enter billing address"
              rows={3}
              value={clientInfo.address}
              onChange={handleChange}
              readOnly={isSavedClient}
            />
          </label>

          {/* Tax and State Information */}
          <div className="invoice-client-grid">
            <label className="invoice-client-field">
              <span>State</span>
              <input
                type="text"
                name="state"
                placeholder="Enter state"
                value={clientInfo.state}
                onChange={handleChange}
                readOnly={isSavedClient}
              />
            </label>

            <label className="invoice-client-field">
              <span>GSTIN / Tax Number</span>
              <input
                type="text"
                name="taxNumber"
                placeholder="Enter tax number"
                value={clientInfo.taxNumber}
                onChange={handleChange}
                readOnly={isSavedClient}
              />
            </label>
          </div>
        </>
      )}
    </section>
  );
}

export default InvoiceClientSelector;