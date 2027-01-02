// Imports
import { useState, useEffect, useCallback, useRef } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { signOut } from "firebase/auth";

// Configuration
import { auth } from "../../config/firebase";
import i18n, {
  supportedAppLanguages,
} from "../../config/i18n";

// API Services
import { getMyProfile } from "../../services/userApi";
import { getBusinessStatus } from "../../features/business/services/businessApi";

// Global Providers
import ConfirmProvider from "../providers/ConfirmProvider";
import CurrencyProvider from "../providers/CurrencyProvider";

// Shared Components
import StoreNavbar from "../../shared/components/StoreNavbar";
import PageTransition from "../../shared/components/PageTransition";
import Footer from "../../shared/components/Footer";

// Environment Variables
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY;

// Business Setup Statuses
const setupStatuses = ["not_started", "in_progress", "skipped", "completed"];

// Routes Without Footer
const hiddenFooterRoutes = ["/login", "/register"];

function Home() {
  const navigate = useNavigate();
  const location = useLocation();

  // Authentication States
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_KEY) || ""
  );

  const [user, setUser] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(Boolean(token));
  const [profileError, setProfileError] = useState("");

  // Business Status States
  const [businessStatus, setBusinessStatus] = useState(null);
  const [loadingBusiness, setLoadingBusiness] = useState(Boolean(token));
  const [businessError, setBusinessError] = useState("");

  // Active Business API Request
  const businessRequest = useRef(null);

  // Business Logo
  const businessLogo = businessStatus?.businessLogo || "";

  // Currency and Regional Preferences
  const defaultCurrency = businessStatus?.defaultCurrency || "";
  const displayCurrency = businessStatus?.displayCurrency || defaultCurrency;
  const locale = businessStatus?.locale || "en";

  // Application Language
  const savedLanguage = token
    ? businessStatus?.appLanguage
    : "";

  const appLanguage = supportedAppLanguages.includes(savedLanguage)
    ? savedLanguage
    : "en";

  // Footer Visibility
  const showFooter = !hiddenFooterRoutes.includes(location.pathname);

  // Synchronize Application Language
  useEffect(() => {
    document.documentElement.lang = appLanguage;

    if (i18n.language !== appLanguage) {
      i18n.changeLanguage(appLanguage).catch(() => {
        console.error("Unable to change application language");
      });
    }
  }, [appLanguage]);

  // Clear Authentication and Business Information
  const clearAuthentication = useCallback(() => {
    businessRequest.current?.abort();
    businessRequest.current = null;

    localStorage.removeItem(TOKEN_KEY);

    setToken("");
    setUser(null);
    setLoadingProfile(false);
    setProfileError("");

    setBusinessStatus(null);
    setLoadingBusiness(false);
    setBusinessError("");

    signOut(auth).catch(() => {
      console.error("Firebase sign-out failed");
    });
  }, []);

  // Load Authenticated User Profile
  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoadingProfile(false);
      return;
    }

    const controller = new AbortController();

    async function loadProfile() {
      setLoadingProfile(true);
      setProfileError("");

      try {
        const response = await getMyProfile(token, controller.signal);

        if (
          controller.signal.aborted ||
          localStorage.getItem(TOKEN_KEY) !== token
        ) {
          return;
        }

        if (response.data.status) {
          setUser(response.data.data);
        } else {
          setProfileError(response.data.message || "User not found");
        }
      } catch (error) {
        if (
          controller.signal.aborted ||
          axios.isCancel(error) ||
          localStorage.getItem(TOKEN_KEY) !== token
        ) {
          return;
        }

        // Handle Invalid Authentication
        if ([401, 403, 404].includes(error.response?.status)) {
          clearAuthentication();
          return;
        }

        setProfileError(
          error.response?.data?.message || "Unable to load user profile"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingProfile(false);
        }
      }
    }

    loadProfile();

    return () => controller.abort();
  }, [token, clearAuthentication]);

  // Load and Refresh Business Status
  const refreshBusinessStatus = useCallback(async () => {
    if (!token || localStorage.getItem(TOKEN_KEY) !== token) {
      return null;
    }

    businessRequest.current?.abort();

    const controller = new AbortController();

    businessRequest.current = controller;

    setLoadingBusiness(true);
    setBusinessError("");

    try {
      const response = await getBusinessStatus(token, controller.signal);

      if (controller.signal.aborted) {
        return null;
      }

      const data = response.data.data;

      // Validate Business Status
      if (!response.data.status || !setupStatuses.includes(data?.setupStatus)) {
        throw new Error("Invalid business setup status");
      }

      setBusinessStatus(data);

      return data;
    } catch (error) {
      if (controller.signal.aborted || axios.isCancel(error)) {
        return null;
      }

      // Handle Invalid Authentication
      if ([401, 403].includes(error.response?.status)) {
        clearAuthentication();
        return null;
      }

      setBusinessError(
        error.response?.data?.message || "Unable to load business details"
      );

      return null;
    } finally {
      if (businessRequest.current === controller) {
        businessRequest.current = null;

        setLoadingBusiness(false);
      }
    }
  }, [token, clearAuthentication]);

  // Initialize Business Status and Refresh Logo
  useEffect(() => {
    if (!token) {
      setBusinessStatus(null);
      setLoadingBusiness(false);
      return;
    }

    refreshBusinessStatus();

    // Refresh Temporary Cloudinary Image URL
    const interval = setInterval(() => {
      if (!businessRequest.current) {
        refreshBusinessStatus();
      }
    }, 4 * 60 * 1000);

    return () => {
      businessRequest.current?.abort();
      businessRequest.current = null;

      clearInterval(interval);
    };
  }, [token, refreshBusinessStatus]);

  // Refresh Navbar After Business Profile Update
  function refreshBusinessLogo() {
    return refreshBusinessStatus();
  }

  // Store Authentication After Login
  function login(accessToken, userData) {
    if (accessToken !== token) {
      businessRequest.current?.abort();
      businessRequest.current = null;

      setBusinessStatus(null);
      setLoadingBusiness(true);
      setLoadingProfile(true);
    }

    localStorage.setItem(TOKEN_KEY, accessToken);

    setToken(accessToken);
    setUser(userData);
    setProfileError("");
    setBusinessError("");
  }

  // Logout User
  function logout() {
    clearAuthentication();

    navigate("/login", {
      replace: true,
    });
  }

  // Application Layout
  return (
    <>
      <ConfirmProvider>
        <CurrencyProvider
          token={token}
          defaultCurrency={defaultCurrency}
          displayCurrency={displayCurrency}
          locale={locale}
        >
          {/* Application Navbar */}
          <StoreNavbar
            user={user}
            token={token}
            logout={logout}
            businessLogo={businessLogo}
          />

          {/* Application Pages */}
          <PageTransition key={location.pathname}>
            <Outlet
              context={{
                user,
                token,
                loadingProfile,
                profileError,

                businessStatus,
                loadingBusiness,
                businessError,
                businessLogo,

                login,
                logout,
                refreshBusinessStatus,
                refreshBusinessLogo,
              }}
            />
          </PageTransition>

          {/* Application Footer */}
          {showFooter && (
            <Footer
              user={user}
              token={token}
            />
          )}
        </CurrencyProvider>
      </ConfirmProvider>
    </>
  );
}

export default Home;