// Imports
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Modal } from "react-bootstrap";
import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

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

// Assets and Styles
import navTypography from "/src/assets/images/Logo.png";
import "../styles/Navbar.css";

// Navigation Links
const navigationLinks = [
  {
    name: "navigation.home",
    path: "/",
    icon: FiHome,
  },
  {
    name: "navigation.invoices",
    path: "/invoices",
    icon: FiFileText,
  },
  {
    name: "navigation.clients",
    path: "/clients",
    icon: FiUsers,
  },
  {
    name: "navigation.items",
    path: "/items",
    icon: FiPackage,
  },
];

function StoreNavbar({ user, token, logout, businessLogo }) {
  // Application Translation
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();

  // Navbar States
  const [showProfile, setShowProfile] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [failedLogo, setFailedLogo] = useState("");

  // Profile References
  const profileRef = useRef(null);
  const profileButtonRef = useRef(null);

  // User Information
  const username =
    user?.name?.trim().split(/\s+/)[0] ||
    t("common.user", { defaultValue: "User" });

  const initial = username.charAt(0).toUpperCase();

  // Prepare Translated Greeting
  const [greetingBefore, greetingAfter = ""] = t("navigation.hello", {
    name: "__USERNAME__",
  }).split("__USERNAME__");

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

  // Toggle Profile Dropdown
  function handleProfileToggle() {
    setShowProfile((previous) => !previous);
  }

  // Close Profile Dropdown
  function handleCloseProfile() {
    setShowProfile(false);
  }

  // Open Logout Confirmation
  function handleLogout() {
    setShowProfile(false);
    setShowLogoutConfirm(true);
  }

  // Cancel Logout
  function handleCancelLogout() {
    setShowLogoutConfirm(false);
  }

  // Confirm Logout
  function confirmLogout() {
    setShowLogoutConfirm(false);
    logout();
  }

  // Frontend UI
  return (
    <>
      <header className="billdesk-header" dir="ltr">
        <nav
          className="billdesk-navbar"
          aria-label={t("navigation.mainNavigation", {
            defaultValue: "Main navigation",
          })}
        >
          {/* Brand and Greeting */}
          <div className="billdesk-brand-group">
            <Link
              to="/"
              className="billdesk-brand"
              onClick={handleCloseProfile}
            >
              <img
                src={navTypography}
                alt="BillQuick"
                className="billdesk-brand-name"
              />
            </Link>

            {token && user && (
              <span className="billdesk-username" dir="auto">
                {greetingBefore}
                <strong dir="auto">{username}</strong>
                {greetingAfter}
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

                  <span dir="auto">{t(item.name)}</span>
                </NavLink>
              ))}
            </div>
          )}

          {/* Authentication and Profile */}
          <div className="billdesk-nav-actions">
            {!token ? (
              <>
                <Link to="/login" className="billdesk-login-btn">
                  {t("navigation.login", {
                    defaultValue: "Log in",
                  })}
                </Link>

                <Link
                  to="/register"
                  className="billdesk-register-btn"
                >
                  {t("navigation.getStarted", {
                    defaultValue: "Get Started",
                  })}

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
                  aria-controls={
                    showProfile ? "profile-dropdown" : undefined
                  }
                  aria-label={t("navigation.toggleProfile", {
                    defaultValue: "Toggle profile details",
                  })}
                >
                  <span className="billdesk-avatar">
                    {avatarContent}
                  </span>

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
                        <div className="billdesk-avatar">
                          {avatarContent}
                        </div>

                        <div className="billdesk-profile-details">
                          <h6 dir="auto">
                            {user?.name ||
                              t("common.user", {
                                defaultValue: "User",
                              })}
                          </h6>

                          <p dir="ltr">{user?.email}</p>
                        </div>
                      </div>

                      <div className="billdesk-dropdown-divider" />

                      <div className="billdesk-profile-links">
                        <Link
                          to="/business-profile"
                          className="billdesk-business-profile-btn"
                          onClick={handleCloseProfile}
                        >
                          <FiBriefcase
                            size={20}
                            aria-hidden="true"
                          />

                          <span dir="auto">
                            {t("navigation.businessProfile")}
                          </span>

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
                          <FiSettings
                            size={20}
                            aria-hidden="true"
                          />

                          <span dir="auto">
                            {t("navigation.settings")}
                          </span>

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
                        <FiLogOut
                          size={20}
                          aria-hidden="true"
                        />

                        <span dir="auto">
                          {t("navigation.logout")}
                        </span>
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
          <Modal.Body dir="ltr">
            <div className="logout-confirm-icon">
              <FiLogOut size={26} aria-hidden="true" />
            </div>

            <h3 id="logout-confirm-title" dir="auto">
              {t("navigation.confirmLogout", {
                defaultValue: "Confirm Logout",
              })}
            </h3>

            <p dir="auto">
              {t("navigation.logoutMessage", {
                defaultValue: "Are you sure you want to logout?",
              })}
            </p>

            <div className="logout-confirm-actions">
              <button
                type="button"
                className="logout-cancel-btn"
                onClick={handleCancelLogout}
              >
                {t("common.cancel")}
              </button>

              <button
                type="button"
                className="logout-yes-btn"
                onClick={confirmLogout}
              >
                {t("navigation.logoutConfirm", {
                  defaultValue: "Yes, Logout",
                })}
              </button>
            </div>
          </Modal.Body>
        </Modal>
      </header>
    </>
  );
}

export default StoreNavbar;
