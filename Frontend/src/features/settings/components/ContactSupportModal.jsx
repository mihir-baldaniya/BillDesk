// Imports
import { useState } from "react";
import { Modal } from "react-bootstrap";

import {
  FiHeadphones,
  FiUser,
  FiMail,
  FiLock,
  FiChevronDown,
  FiSend,
  FiX,
  FiCheckCircle,
} from "react-icons/fi";

import { sendSupportRequest } from "../services/supportApi";

import "../styles/ContactSupportModal.css";

function ContactSupportModal({
  show,
  user,
  token,
  onClose,
  initialRequestType = "General Support",
}) {
  // Form Data
  const [requestType, setRequestType] = useState(initialRequestType);
  const [message, setMessage] = useState("");

  // Loading and Notifications
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Logged-in User Details
  const name = user?.name || "";
  const email = user?.email || "";

  // Available Request Types
  const requestTypes = [
    "General Support",
    "Privacy Policy Inquiry",
  ];

  // Close Modal and Reset Form
  function handleClose() {
    if (saving) return;

    setRequestType(initialRequestType);
    setMessage("");
    setError("");
    setSuccess("");

    onClose();
  }

  // Submit Support Request
  function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    // Check User Authentication
    if (!token || !user) {
      setError("Please log in to contact support");
      return;
    }

    // Validate Message
    if (message.trim() === "") {
      setError("Please enter your message");
      return;
    }

    if (message.trim().length > 2000) {
      setError("Message cannot exceed 2000 characters");
      return;
    }

    const data = {
      requestType: requestType,
      message: message.trim(),
    };

    setSaving(true);

    // Send Support Request
    sendSupportRequest(token, data)
      .then((response) => {
        setSuccess(response.data.message);
        setMessage("");
      })
      .catch((error) => {
        setError(
          error.response?.data?.message ||
            "Unable to send message. Please try again.",
        );
      })
      .finally(() => {
        setSaving(false);
      });
  }

  return (
    <>
      <Modal
        show={show}
        onHide={handleClose}
        centered
        backdrop={saving ? "static" : true}
        keyboard={!saving}
        className="contact-support-modal"
        aria-labelledby="contact-support-title"
      >
        {/* Modal Header */}
        <div className="contact-support-header">
          <div className="contact-support-heading">
            <div className="contact-support-icon">
              <FiHeadphones size={24} />
            </div>

            <div>
              <h2 id="contact-support-title">Contact Support</h2>
              <p>How can we help you?</p>
            </div>
          </div>

          <button
            type="button"
            className="contact-support-close"
            onClick={handleClose}
            disabled={saving}
            aria-label="Close support form"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Success State */}
        {success ? (
          <div className="contact-support-success">
            <div className="contact-success-icon">
              <FiCheckCircle size={36} />
            </div>

            <h3>Message Sent Successfully</h3>

            <p role="status">{success}</p>

            <p>
              Our support team can respond to your registered
              email address.
            </p>

            <button
              type="button"
              className="contact-support-submit"
              onClick={handleClose}
            >
              Done
            </button>
          </div>
        ) : (
          <form
            className="contact-support-form"
            onSubmit={handleSubmit}
          >
            {/* Form Body */}
            <div className="contact-support-body">
              <fieldset disabled={saving}>
                {/* User Name */}
                <div className="contact-support-group">
                  <label htmlFor="support-name">Full Name</label>

                  <div className="contact-support-input">
                    <FiUser size={17} />

                    <input
                      id="support-name"
                      type="text"
                      value={name}
                      readOnly
                    />

                    <FiLock size={14} />
                  </div>
                </div>

                {/* User Email */}
                <div className="contact-support-group">
                  <label htmlFor="support-email">
                    Email Address
                  </label>

                  <div className="contact-support-input">
                    <FiMail size={17} />

                    <input
                      id="support-email"
                      type="email"
                      value={email}
                      readOnly
                    />

                    <FiLock size={14} />
                  </div>
                </div>

                {/* Request Type */}
                <div className="contact-support-group">
                  <label htmlFor="support-request">
                    Request Type
                  </label>

                  <div className="contact-support-select">
                    <select
                      id="support-request"
                      value={requestType}
                      onChange={(event) =>
                        setRequestType(event.target.value)
                      }
                    >
                      {requestTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>

                    <FiChevronDown size={17} />
                  </div>
                </div>

                {/* Support Message */}
                <div className="contact-support-group">
                  <label htmlFor="support-message">
                    Message <span>*</span>
                  </label>

                  <textarea
                    id="support-message"
                    value={message}
                    onChange={(event) =>
                      setMessage(event.target.value)
                    }
                    placeholder="Describe your question or issue..."
                    rows={5}
                    maxLength={2000}
                    required
                  />

                  <div className="contact-support-count">
                    {message.length} / 2000
                  </div>
                </div>
              </fieldset>

              {/* Error Notification */}
              {error && (
                <div
                  className="contact-support-error"
                  role="alert"
                >
                  {error}
                </div>
              )}
            </div>

            {/* Form Footer */}
            <div className="contact-support-footer">
              <button
                type="submit"
                className="contact-support-submit"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <span className="contact-support-spinner" />
                    Sending Message...
                  </>
                ) : (
                  <>
                    <FiSend size={17} />
                    Send Message
                  </>
                )}
              </button>

              <p>
                Our support team can respond to your registered
                email address.
              </p>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}

export default ContactSupportModal;