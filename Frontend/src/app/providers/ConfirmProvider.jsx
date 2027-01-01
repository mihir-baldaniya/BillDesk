// Imports
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useLocation } from "react-router-dom";

// Shared Components
import MessageModal from "../../shared/components/MessageModal";

// Confirmation Context
const ConfirmContext = createContext(null);

function ConfirmProvider({ children }) {
  const location = useLocation();

  // Confirmation Modal State
  const [dialog, setDialog] = useState(null);

  // Active Confirmation Request
  const resolver = useRef(null);

  // Open Confirmation Modal
  const confirm = useCallback((options) => {
    if (resolver.current) {
      return Promise.resolve(false);
    }

    return new Promise((resolve) => {
      resolver.current = resolve;

      setDialog({
        type: "warning",
        title: "Confirmation required",
        confirmText: "Yes, continue",
        cancelText: "Cancel",

        ...(typeof options === "string"
          ? { message: options }
          : options),
      });
    });
  }, []);

  // Resolve Confirmation Request
  const closeDialog = useCallback((confirmed) => {
    const resolve = resolver.current;

    resolver.current = null;

    setDialog(null);

    resolve?.(confirmed);
  }, []);

  // Cancel Confirmation After Navigation
  useEffect(() => {
    closeDialog(false);
  }, [location.key, closeDialog]);

  // Clear Pending Confirmation on Unmount
  useEffect(() => {
    return () => {
      resolver.current?.(false);
      resolver.current = null;
    };
  }, []);

  // Frontend UI
  return (
    <>
      <ConfirmContext.Provider value={confirm}>
        {children}

        <MessageModal
          show={Boolean(dialog)}
          type={dialog?.type}
          title={dialog?.title}
          message={dialog?.message}
          confirmText={dialog?.confirmText}
          cancelText={dialog?.cancelText}
          showCancel
          onClose={() => closeDialog(false)}
          onConfirm={() => closeDialog(true)}
        />
      </ConfirmContext.Provider>
    </>
  );
}

// Access Global Confirmation
export function useConfirm() {
  const confirm = useContext(ConfirmContext);

  if (!confirm) {
    throw new Error(
      "useConfirm must be used inside ConfirmProvider",
    );
  }

  return confirm;
}

export default ConfirmProvider;