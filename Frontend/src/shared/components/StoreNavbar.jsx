import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Modal } from "react-bootstrap";
import { Link, NavLink } from "react-router-dom";
import {
  FiHome,
  FiFileText,
  FiUsers,
  FiPackage,
  FiBriefcase,
  FiSettings,
  FiLogOut,
  FiChevronDown,
  FiChevronRight,
  FiArrowRight,
} from "react-icons/fi";

import navTypography from "/src/assets/images/Logo.png";
import "../styles/Navbar.css";

const navigationLinks = [
  {
    name: "Home",
    path: "/",
    icon: FiHome,
  },
  {
    name: "Invoices",
    path: "/invoices",
    icon: FiFileText,
  },
  {
    name: "Clients",
    path: "/clients",
    icon: FiUsers,
  },
  {
    name: "Items",
    path: "/items",
    icon: FiPackage,
  },
];

function StoreNavbar({ user, token, logout, businessLogo }) {
  const reduceMotion = useReducedMotion();
  const [showProfile, setShowProfile] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [failedLogo, setFailedLogo] = useState("");

  const profileRef = useRef(null);
  const profileButtonRef = useRef(null);

  const username = user?.name?.trim().split(/\s+/)[0] || "User";
  const initial = username.charAt(0).toUpperCase();

  // Profile Image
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

  // Close Profile Dropdown
  useEffect(() => {
    if (!showProfile) return;

    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setShowProfile(false);
        profileButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showProfile]);

  function handleProfileToggle() {
    setShowProfile((previous) => !previous);
  }

  function handleCloseProfile() {
    setShowProfile(false);
  }

  function handleLogout() {
    setShowProfile(false);
    setShowLogoutConfirm(true);
  }

  function handleCancelLogout() {
    setShowLogoutConfirm(false);
  }

  function confirmLogout() {
    setShowLogoutConfirm(false);
    logout();
  }

  return (
    <header className="billdesk-header">
      <nav className="billdesk-navbar" aria-label="Main navigation">
        {/* Brand and Greeting */}
        <div className="billdesk-brand-group">
          <Link to="/" className="billdesk-brand" onClick={handleCloseProfile}>
            <img
              src={navTypography}
              alt="BillQuick"
              className="billdesk-brand-name"
            />
          </Link>

          {token && user && (
            <span className="billdesk-username">
              Hello, <strong>{username}</strong>
            </span>
          )}
        </div>

        {/* Navigation Links */}
        {token && user && (
          <div className="billdesk-desktop-navigation">
            {navigationLinks.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={handleCloseProfile}
                className={({ isActive }) =>
                  `billdesk-nav-link${isActive ? " active" : ""}`
                }
              >
                <item.icon
                  className="billdesk-nav-icon"
                  size={20}
                  aria-hidden="true"
                />

                <span>{item.name}</span>
              </NavLink>
            ))}
          </div>
        )}

        {/* Authentication and Profile */}
        <div className="billdesk-nav-actions">
          {!token ? (
            <>
              <Link to="/login" className="billdesk-login-btn">
                Log in
              </Link>

              <Link to="/register" className="billdesk-register-btn">
                Get Started
                <FiArrowRight size={18} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <div className="billdesk-profile" ref={profileRef}>
              <button
                ref={profileButtonRef}
                type="button"
                className="billdesk-profile-btn"
                onClick={handleProfileToggle}
                aria-expanded={showProfile}
                aria-controls={showProfile ? "profile-dropdown" : undefined}
                aria-label="Toggle profile details"
              >
                <span className="billdesk-avatar">{avatarContent}</span>

                <FiChevronDown
                  size={18}
                  className={`billdesk-chevron${showProfile ? " is-open" : ""}`}
                  aria-hidden="true"
                />
              </button>

              {/* Profile Dropdown */}
              <AnimatePresence>
                {showProfile && (
                  <motion.div
                    key="profile-dropdown"
                    id="profile-dropdown"
                    className="billdesk-profile-dropdown"
                    initial={{
                      opacity: reduceMotion ? 1 : 0,
                      y: reduceMotion ? 0 : -10,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    exit={{
                      opacity: reduceMotion ? 1 : 0,
                      y: reduceMotion ? 0 : -10,
                    }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.3,
                      ease: "easeOut",
                    }}
                  >
                    <div className="billdesk-profile-info">
                      <div className="billdesk-avatar">{avatarContent}</div>

                      <div className="billdesk-profile-details">
                        <h6>{user?.name || "User"}</h6>
                        <p>{user?.email}</p>
                      </div>
                    </div>

                    <div className="billdesk-dropdown-divider" />

                    <div className="billdesk-profile-links">
                      <Link
                        to="/business-profile"
                        className="billdesk-business-profile-btn"
                        onClick={handleCloseProfile}
                      >
                        <FiBriefcase size={20} aria-hidden="true" />

                        <span>My Business Profile</span>

                        <FiChevronRight
                          size={16}
                          className="billdesk-profile-arrow"
                          aria-hidden="true"
                        />
                      </Link>

                      <Link
                        to="/settings"
                        className="billdesk-business-profile-btn"
                        onClick={handleCloseProfile}
                      >
                        <FiSettings size={20} aria-hidden="true" />

                        <span>Settings</span>

                        <FiChevronRight
                          size={16}
                          className="billdesk-profile-arrow"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>

                    <div className="billdesk-dropdown-divider" />

                    <button
                      type="button"
                      className="billdesk-logout-btn"
                      onClick={handleLogout}
                    >
                      <FiLogOut size={20} aria-hidden="true" />
                      <span>Logout</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </nav>

      {/* Logout Confirmation */}
      <Modal
        show={showLogoutConfirm}
        onHide={handleCancelLogout}
        centered
        size="sm"
        className="logout-confirm-modal"
        aria-labelledby="logout-confirm-title"
      >
        <Modal.Body>
          <div className="logout-confirm-icon">
            <FiLogOut size={26} aria-hidden="true" />
          </div>

          <h3 id="logout-confirm-title">Confirm Logout</h3>

          <p>Are you sure you want to logout?</p>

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
  );
}

export default StoreNavbar;
