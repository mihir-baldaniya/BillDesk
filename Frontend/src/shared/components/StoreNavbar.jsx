// Imports
import { useEffect, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { Link, NavLink } from "react-router-dom";
import navTypography from "/src/assets/images/NAV-TYPO.png";

import "../styles/Navbar.css";

// Desktop Navigation Configuration
const navigationLinks = [
  {
    name: "Home",
    path: "/",
    icon: "M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10",
    available: true,
  },
  {
    name: "Invoices",
    path: "/invoices",
    icon: "M5 3h14v18l-3-2-4 2-4-2-3 2V3ZM8 7h8M8 11h8M8 15h5",
    available: false,
  },
  {
    name: "Clients",
    path: "/clients",
    icon: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M17 15a4 4 0 0 1 5 4v2M17 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    available: true,
  },
  {
    name: "Items",
    path: "/items",
    icon: "M4 7h16v14H4zM3 3h18v4H3zM9 11h6",
    available: true,
  },
];

function StoreNavbar({ user, token, logout, businessLogo }) {
  // Profile and Logout Modal State
  const [showProfile, setShowProfile] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [failedLogo, setFailedLogo] = useState("");

  // Profile Dropdown Reference
  const profileRef = useRef(null);

  // User Profile Information
  const username = user?.name?.split(" ")[0] || "User";
  const initial = username.charAt(0).toUpperCase();

  // Display Business Logo or Username Initial
  const avatarContent =
    businessLogo && businessLogo !== failedLogo ? (
      <img
        src={businessLogo}
        className="billdesk-avatar-image"
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailedLogo(businessLogo)}
      />
    ) : (
      initial
    );

  // Close Profile Dropdown When Clicking Outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    };

    document.addEventListener("pointerdown", handleClickOutside);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
    };
  }, []);

  // Toggle Profile Dropdown
  const handleProfileToggle = () => {
    setShowProfile((previousState) => !previousState);
  };

  // Close Profile Dropdown
  const handleCloseProfile = () => {
    setShowProfile(false);
  };

  // Open Logout Confirmation
  const handleLogout = () => {
    setShowProfile(false);
    setShowLogoutConfirm(true);
  };

  // Cancel Logout
  const handleCancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  // Confirm Logout
  const confirmLogout = () => {
    setShowLogoutConfirm(false);
    logout();
  };

  // Prepare Desktop Navigation Links
  const desktopNavigation = navigationLinks.map((item) => {
    const content = (
      <>
        <span className="billdesk-nav-icon">
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={item.icon} />
          </svg>
        </span>

        <span>{item.name}</span>
      </>
    );

    return item.available ? (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.path === "/"}
        className={({ isActive }) =>
          `billdesk-nav-link ${isActive ? "active" : ""}`
        }
      >
        {content}
      </NavLink>
    ) : (
      <span
        key={item.path}
        className="billdesk-nav-link"
        aria-disabled="true"
      >
        {content}
      </span>
    );
  });

  // Frontend UI
  return (
    <>
      <header className="billdesk-header">
        <nav className="billdesk-navbar">

          {/* Brand Logo */}
          <Link to="/" className="billdesk-brand">
            <div className="billdesk-logo">
              <svg
                width="25"
                height="25"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                <path d="M14 2v6h6" />
                <path d="M8 13h8" />
                <path d="M8 17h6" />
              </svg>
            </div>

            {/* Brand Typography */}
            <img
              src={navTypography}
              alt="BillQuick"
              className="billdesk-brand-name"
            />
          </Link>

          {/* Desktop Navigation */}
          {token && user && (
            <div
              className="billdesk-desktop-navigation"
              role="group"
              aria-label="Main navigation"
            >
              {desktopNavigation}
            </div>
          )}

          {/* Authentication and User Profile */}
          <div className="billdesk-nav-actions">
            {!token ? (
              <>
                {/* Login Button */}
                <Link to="/login" className="billdesk-login-btn">
                  Log in
                </Link>

                {/* Registration Button */}
                <Link to="/register" className="billdesk-register-btn">
                  Get Started

                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </Link>
              </>
            ) : (
              <div className="billdesk-profile" ref={profileRef}>

                {/* Profile Dropdown Toggle */}
                <button
                  type="button"
                  className="billdesk-profile-btn"
                  onClick={handleProfileToggle}
                  aria-expanded={showProfile}
                  aria-label="Toggle profile details"
                >
                  <span className="billdesk-username">
                    Hello, <strong>{username}</strong>
                  </span>

                  <span className="billdesk-avatar">
                    {avatarContent}
                  </span>

                  <svg
                    className={`billdesk-chevron ${
                      showProfile ? "is-open" : ""
                    }`}
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {/* Profile Dropdown */}
                {showProfile && (
                  <div className="billdesk-profile-dropdown">

                    {/* User Information */}
                    <div className="billdesk-profile-info">
                      <div className="billdesk-avatar">
                        {avatarContent}
                      </div>

                      <div className="billdesk-profile-details">
                        <h6>{user?.name || "User"}</h6>
                        <p>{user?.email}</p>
                      </div>
                    </div>

                    <div className="billdesk-dropdown-divider" />

                    {/* Business Profile Link */}
                    <Link
                      to="/business-profile"
                      className="billdesk-business-profile-btn"
                      onClick={handleCloseProfile}
                    >
                      <svg
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect
                          x="4"
                          y="3"
                          width="16"
                          height="18"
                          rx="2"
                        />
                        <path d="M9 21v-4h6v4" />
                        <path d="M9 7h.01M15 7h.01" />
                        <path d="M9 11h.01M15 11h.01" />
                        <path d="M9 14h.01M15 14h.01" />
                      </svg>

                      <span>My Business Profile</span>
                    </Link>

                    {/* Settings Link */}
                    <Link
                      to="/settings"
                      className="billdesk-business-profile-btn"
                      onClick={handleCloseProfile}
                    >
                      <svg
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 2h4l.6 2.7 1.8 1 2.6-.8 2 3.5-2 1.9v2.1l2 1.9-2 3.5-2.6-.8-1.8 1L14 21h-4l-.6-2.7-1.8-1-2.6.8-2-3.5 2-1.9v-2.1L3 8.7l2-3.5 2.6.8 1.8-1L10 2Z" />
                        <circle cx="12" cy="11.5" r="3" />
                      </svg>

                      <span>Settings</span>
                    </Link>

                    {/* Logout Button */}
                    <button
                      type="button"
                      className="billdesk-logout-btn"
                      onClick={handleLogout}
                    >
                      <svg
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 17l5-5-5-5" />
                        <path d="M15 12H3" />
                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                      </svg>

                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </nav>

        {/* Logout Confirmation Modal */}
        <Modal
          show={showLogoutConfirm}
          onHide={handleCancelLogout}
          centered
          size="sm"
          className="logout-confirm-modal"
          aria-labelledby="logout-confirm-title"
        >
          <Modal.Body>

            {/* Confirmation Icon */}
            <div className="logout-confirm-icon">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 17l5-5-5-5" />
                <path d="M15 12H3" />
                <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
              </svg>
            </div>

            {/* Confirmation Message */}
            <h3 id="logout-confirm-title">Confirm Logout</h3>

            <p>Are you sure you want to logout?</p>

            {/* Confirmation Actions */}
            <div className="logout-confirm-actions">
              <button
                type="button"
                className="logout-cancel-btn"
                onClick={handleCancelLogout}
              >
                Cancel
              </button>

              <button
                type="button"
                className="logout-yes-btn"
                onClick={confirmLogout}
              >
                Yes, Logout
              </button>
            </div>
          </Modal.Body>
        </Modal>
      </header>
    </>
  );
}

export default StoreNavbar;