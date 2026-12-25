import { useState } from "react";
import { Offcanvas } from "react-bootstrap";
import { FiX, FiPlus, FiCheck } from "react-icons/fi";

import "../styles/ClientForm.css";
function ClientForm({
  show,
  client,
  saving,
  error,
  onClose,
  onSubmit,
}) {
  // Form Mode
  const isUpdate = Boolean(client);

  // Client Information
  const [form, setForm] = useState({
    name: client?.name || "",
    phone: client?.phone || "",
    email: client?.email || "",
    businessName: client?.businessName || "",
    address: client?.address || "",
    city: client?.city || "",
    state: client?.state || "",
    country: client?.country || "India",
    gstNumber: client?.gstNumber || "",
  });

  // Handle Input Changes
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Submit Client Information
  function handleSubmit(event) {
    event.preventDefault();

    if (!saving) {
      onSubmit(form);
    }
  }

  return (
    <>
      <Offcanvas
        show={show}
        onHide={onClose}
        placement="bottom"
        className="client-form-sheet"
        backdrop={saving ? "static" : true}
        keyboard={!saving}
        aria-labelledby="client-form-title"
      >
        {/* Form Header */}
        <div className="client-form-header">
          <div className="client-form-handle" />

          <div className="client-form-heading">
            <h2 id="client-form-title">
              {isUpdate ? "Update Client" : "New Client"}
            </h2>

            <button
              type="button"
              className="client-form-close"
              onClick={onClose}
              disabled={saving}
              aria-label="Close client form"
            >
              <FiX size={21} />
            </button>
          </div>

          <p>
            {isUpdate
              ? "Update your existing client information."
              : "Add client information for future invoices."}
          </p>
        </div>

        {/* Client Form */}
        <form className="client-form" onSubmit={handleSubmit}>
          <Offcanvas.Body className="client-form-body">
            <fieldset disabled={saving}>
              {/* Client Name */}
              <div className="client-form-group">
                <label htmlFor="client-name">
                  Client Name <span>*</span>
                </label>

                <input
                  id="client-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter client name"
                  required
                />
              </div>

              {/* Contact Information */}
              <div className="client-form-grid">
                <div className="client-form-group">
                  <label htmlFor="client-phone">
                    Phone Number <span>*</span>
                  </label>

                  <input
                    id="client-phone"
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    required
                  />
                </div>

                <div className="client-form-group">
                  <label htmlFor="client-email">Email Address</label>

                  <input
                    id="client-email"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Enter email address"
                  />
                </div>
              </div>

              {/* Business Information */}
              <div className="client-form-group">
                <label htmlFor="client-business">Business Name</label>

                <input
                  id="client-business"
                  type="text"
                  name="businessName"
                  value={form.businessName}
                  onChange={handleChange}
                  placeholder="Shop, brand or company name"
                />
              </div>

              {/* Address Information */}
              <div className="client-form-group">
                <label htmlFor="client-address">Address</label>

                <textarea
                  id="client-address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter complete address"
                  rows={3}
                />
              </div>

              <div className="client-form-grid">
                <div className="client-form-group">
                  <label htmlFor="client-city">City</label>

                  <input
                    id="client-city"
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                  />
                </div>

                <div className="client-form-group">
                  <label htmlFor="client-state">State</label>

                  <input
                    id="client-state"
                    type="text"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                  />
                </div>
              </div>

              {/* Country and GST */}
              <div className="client-form-grid">
                <div className="client-form-group">
                  <label htmlFor="client-country">Country</label>

                  <input
                    id="client-country"
                    type="text"
                    name="country"
                    value={form.country}
                    onChange={handleChange}
                    placeholder="Enter country"
                  />
                </div>

                <div className="client-form-group">
                  <label htmlFor="client-gst">GST Number</label>

                  <input
                    id="client-gst"
                    type="text"
                    name="gstNumber"
                    value={form.gstNumber}
                    onChange={handleChange}
                    placeholder="Enter GSTIN"
                  />
                </div>
              </div>
            </fieldset>

            {/* Error Message */}
            {error && (
              <div className="client-form-error" role="alert">
                {error}
              </div>
            )}
          </Offcanvas.Body>

          {/* Submit Button */}
          <div className="client-form-footer">
            <button
              type="submit"
              className="client-form-submit"
              disabled={saving}
            >
              {saving ? (
                <span className="client-form-spinner" />
              ) : isUpdate ? (
                <FiCheck size={18} />
              ) : (
                <FiPlus size={18} />
              )}

              {saving
                ? "Saving..."
                : isUpdate
                  ? "Save Changes"
                  : "Add Client"}
            </button>
          </div>
        </form>
      </Offcanvas>
    </>
  );
}

export default ClientForm;