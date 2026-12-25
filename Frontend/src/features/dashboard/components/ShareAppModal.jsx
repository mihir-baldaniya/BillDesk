import { useState } from "react";
import { Modal } from "react-bootstrap";
import { FaWhatsapp } from "react-icons/fa";
import { SiGmail } from "react-icons/si";
import { FiLink, FiCopy, FiChevronRight } from "react-icons/fi";
import shareImage from "../../../assets/images/Share.png";
import "../styles/ShareAppModal.css";

const APP_URL = import.meta.env.VITE_PUBLIC_APP_URL || "";

// Professional Sharing Message
const SHARE_MESSAGE = `Discover BillQuick!

Smart invoicing. Simpler business.

Explore a smarter way to manage your invoices, organize your clients and simplify your business operations.

Get started with BillQuick:
${APP_URL}`;

function ShareAppModal({ show, onHide }) {
  const [message, setMessage] = useState("");

  // Sharing Links
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    SHARE_MESSAGE,
  )}`;

  const emailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(
    "Discover BillQuick",
  )}&body=${encodeURIComponent(SHARE_MESSAGE)}`;

  // Copy Website Link
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(APP_URL);
      setMessage("Link copied successfully!");
    } catch (error) {
      setMessage("Unable to copy link.");
    }
  }

  function handleClose() {
    setMessage("");
    onHide();
  }

  return (
    <>
      <Modal
        show={show}
        onHide={handleClose}
        centered
        className="share-app-modal"
      >
        <Modal.Header closeButton>
          <Modal.Title>Share BillQuick</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {/* Promotional Image */}
          <div className="share-image-container">
            <img
              src={shareImage}
              alt="BillQuick promotional image"
              className="share-preview-image"
            />
          </div>

          {/* Sharing Options */}
          <div className="share-options">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="share-option"
            >
              <span className="share-option-icon whatsapp-icon">
                <FaWhatsapp size={28} />
              </span>

              <div className="share-option-text">
                <h4>WhatsApp</h4>
                <p>Share with your contacts</p>
              </div>

              <FiChevronRight className="share-arrow" />
            </a>

            <a
              href={emailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="share-option"
            >
              <span className="share-option-icon email-icon">
                <SiGmail size={25} />
              </span>

              <div className="share-option-text">
                <h4>Email</h4>
                <p>Share through Gmail</p>
              </div>

              <FiChevronRight className="share-arrow" />
            </a>
          </div>

          {/* Website Link */}
          <div className="share-link-box">
            <FiLink size={17} />

            <input
              type="text"
              value={APP_URL}
              placeholder="Website URL not configured"
              aria-label="BillQuick website link"
              readOnly
            />
          </div>

          <button
            type="button"
            className="share-copy-btn"
            onClick={handleCopy}
            disabled={!APP_URL}
          >
            <FiCopy size={17} />
            Copy Link
          </button>

          {message && (
            <p className="share-message" role="status">
              {message}
            </p>
          )}
        </Modal.Body>
      </Modal>
    </>
  );
}

export default ShareAppModal;
