// Imports
import { useEffect, useState } from "react";
import {
  Navigate,
  useLocation,
  useOutletContext,
} from "react-router-dom";
import axios from "axios";

// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;

// Loading and Error Status
function RouteStatus({ message, retry = false }) {
  return (
    <>
      <div className="auth-status" role="status">
        <p>{message}</p>

        {retry && (
          <button
            type="button"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
        )}
      </div>
    </>
  );
}

// Business Setup Protection
function BusinessGuard({ children, token, pathname }) {
  // Business Status
  const [isSetupComplete, setIsSetupComplete] = useState(null);

  // Business Status Error
  const [error, setError] = useState("");

  // Load Business Setup Status
  useEffect(() => {
    const controller = new AbortController();

    async function loadBusinessStatus() {
      setError("");
      setIsSetupComplete(null);

      try {
        const response = await axios.get(
          `${API_URL}/details/status`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        const data = response.data.data;

        if (
          !response.data.status ||
          typeof data?.isSetupComplete !== "boolean"
        ) {
          throw new Error("Invalid business status");
        }

        setIsSetupComplete(data.isSetupComplete);
      } catch (error) {
        if (controller.signal.aborted || axios.isCancel(error)) {
          return;
        }

        setError(
          error.response?.data?.message ||
            "Unable to check business status",
        );
      }
    }

    loadBusinessStatus();

    return () => controller.abort();
  }, [token]);

  // Business Status Error
  if (error) {
    return (
      <>
        <RouteStatus message={error} retry />
      </>
    );
  }

  // Business Status Loading
  if (isSetupComplete === null) {
    return (
      <>
        <RouteStatus message="Loading business details..." />
      </>
    );
  }

  // Redirect Incomplete Business Setup
  if (!isSetupComplete && pathname !== "/business-setup") {
    return (
      <>
        <Navigate to="/business-setup" replace />
      </>
    );
  }

  // Redirect Completed Business Setup
  if (isSetupComplete && pathname === "/business-setup") {
    return (
      <>
        <Navigate to="/" replace />
      </>
    );
  }

  return <>{children}</>;
}

// Authentication Protection
function ProtectedRoute({ children }) {
  const {
    user,
    token,
    loadingProfile,
    profileError,
  } = useOutletContext();

  const { pathname } = useLocation();

  // Verify Authentication
  if (!token) {
    return (
      <>
        <Navigate to="/login" replace />
      </>
    );
  }

  // Profile Loading
  if (loadingProfile) {
    return (
      <>
        <RouteStatus message="Loading your profile..." />
      </>
    );
  }

  // Profile Error
  if (profileError) {
    return (
      <>
        <RouteStatus message={profileError} retry />
      </>
    );
  }

  // Verify User Profile
  if (!user) {
    return (
      <>
        <Navigate to="/login" replace />
      </>
    );
  }

  // Verify Business Setup
  return (
    <>
      <BusinessGuard
        key={`${user._id}:${pathname}`}
        token={token}
        pathname={pathname}
      >
        {children}
      </BusinessGuard>
    </>
  );
}

export default ProtectedRoute;