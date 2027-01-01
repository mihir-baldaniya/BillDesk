// Imports
import { useEffect } from "react";

// API Services
import { getBusinessDetails } from "../services/businessApi";

// Image Refresh Configuration
const REFRESH_INTERVAL = 4 * 60 * 1000;
const RETRY_INTERVAL = 60 * 1000;

// Refresh Temporary Business Image URLs
function useBusinessImageRefresh({
  token,
  loading,
  reloadKey,
  setDetails,
}) {
  useEffect(() => {
    if (!token || loading) return;

    const controller = new AbortController();

    let refreshing = false;
    let lastRefresh = Date.now();
    let lastAttempt = 0;

    // Refresh Business Logo and Signature
    async function refreshImages() {
      if (
        refreshing ||
        controller.signal.aborted
      ) {
        return;
      }

      const now = Date.now();

      if (
        now - lastRefresh < REFRESH_INTERVAL ||
        now - lastAttempt < RETRY_INTERVAL
      ) {
        return;
      }

      refreshing = true;
      lastAttempt = now;

      try {
        const response = await getBusinessDetails(
          token,
          false,
          controller.signal,
        );

        if (
          controller.signal.aborted ||
          !response.data.status
        ) {
          return;
        }

        const data = response.data.data;

        if (!data?._id) return;

        // Update Image URLs Without Changing Form Data
        setDetails((previous) => {
          if (
            !previous ||
            previous._id !== data._id
          ) {
            return previous;
          }

          return {
            ...previous,

            businessLogo:
              typeof data.businessLogo === "string"
                ? data.businessLogo
                : previous.businessLogo,

            signature:
              typeof data.signature === "string"
                ? data.signature
                : previous.signature,
          };
        });

        lastRefresh = Date.now();
      } catch {
        // Retry Automatically After Temporary API Failure
      } finally {
        refreshing = false;
      }
    }

    // Periodically Check Image Expiration
    const timer = setInterval(
      refreshImages,
      RETRY_INTERVAL,
    );

    // Refresh Images When Returning to Browser Tab
    function handleVisibilityChange() {
      if (
        document.visibilityState === "visible"
      ) {
        refreshImages();
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    window.addEventListener(
      "focus",
      refreshImages,
    );

    // Cleanup
    return () => {
      controller.abort();

      clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      window.removeEventListener(
        "focus",
        refreshImages,
      );
    };
  }, [
    token,
    loading,
    reloadKey,
    setDetails,
  ]);
}

export default useBusinessImageRefresh;