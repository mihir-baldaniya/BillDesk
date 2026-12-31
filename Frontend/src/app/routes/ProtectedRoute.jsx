import { useEffect, useState } from "react";
import { Navigate, useLocation, useOutletContext } from "react-router-dom";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Loading and Error Message
function RouteStatus({ message, retry = false }) {
  return (
    <>
      <div className="auth-status">
        <p>{message}</p>

        {retry && (
          <button onClick={() => window.location.reload()}>Try Again</button>
        )}
      </div>
    </>
  );
}

// Verify Business Profile - details/status
function BusinessGuard({ children, token, pathname }) {
  const [isSetupComplete, setIsSetupComplete] = useState(null);
  const [error, setError] = useState("");

  // Fetch Business Status
  useEffect(() => {
    const controller = new AbortController();

    setIsSetupComplete(null);
    setError("");

    axios
      .get(`${API_URL}/details/status`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      })
      .then((response) => {
        const status = response.data.data?.isSetupComplete;

        if (typeof status !== "boolean") {
          throw new Error("Invalid business status");
        }

        setIsSetupComplete(status);
      })
      .catch((error) => {
        if (axios.isCancel(error)) return;

        setError(
          error.response?.data?.message || "Unable to check business status",
        );
      });

    return () => controller.abort();
  }, [token]);

  // Business Status Loading Error
  if (error) {
    return (
      <>
        <RouteStatus message={error} retry />
      </>
    );
  }

  if (isSetupComplete === null) {
    return (
      <>
        <RouteStatus message="Loading business details..." />
      </>
    );
  }

  // Redirect According to Business Status
  if (!isSetupComplete) {
    if (pathname !== "/business-setup") {
      return (
        <>
          <Navigate to="/business-setup" replace />
        </>
      );
    }
  } else if (pathname === "/business-setup") {
    return (
      <>
        <Navigate to="/" replace />
      </>
    );
  }

  return <>{children}</>;
}

// Verify User Authentication
function ProtectedRoute({ children }) {
  const { user, token, loadingProfile, profileError } = useOutletContext();

  const { pathname } = useLocation();

  if (!token) {
    return (
      <>
        <Navigate to="/login" replace />
      </>
    );
  }

  if (loadingProfile) {
    return (
      <>
        <RouteStatus message="Loading your profile..." />
      </>
    );
  }

  if (profileError) {
    return (
      <>
        <RouteStatus message={profileError} retry />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Navigate to="/login" replace />
      </>
    );
  }

  // Check Business Profile After Authentication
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
