// Imports
import { useEffect, useState } from "react";
import { FiEye } from "react-icons/fi";

// Invoice Templates
import ClassicTemplate from "../templates/ClassicTemplate";
import ModernTemplate from "../templates/ModernTemplate";
import MinimalTemplate from "../templates/MinimalTemplate";
import CorporateTemplate from "../templates/CorporateTemplate";
import ElegantTemplate from "../templates/ElegantTemplate";

// Styles
import "../styles/InvoicePreview.css";

// Desktop Media Query
const DESKTOP_QUERY =
  "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

// Available Invoice Templates
const templates = {
  classic: {
    name: "Classic",
    component: ClassicTemplate,
  },
  modern: {
    name: "Modern",
    component: ModernTemplate,
  },
  minimal: {
    name: "Minimal",
    component: MinimalTemplate,
  },
  corporate: {
    name: "Corporate",
    component: CorporateTemplate,
  },
  elegant: {
    name: "Elegant",
    component: ElegantTemplate,
  },
};

function InvoicePreview({
  invoice,
  business = {},
  items = [],
  totals = {},
  calculationError = "",
}) {
  // Desktop Mode
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia(DESKTOP_QUERY).matches,
  );

  // Detect Screen and Input Changes
  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_QUERY);

    function handleScreenChange() {
      setIsDesktop(mediaQuery.matches);
    }

    handleScreenChange();

    mediaQuery.addEventListener("change", handleScreenChange);

    return () => {
      mediaQuery.removeEventListener("change", handleScreenChange);
    };
  }, []);

  // Disable Preview on Mobile and Tablet
  if (isDesktop === false) return null;

  // Check Invoice Information
  if (!invoice) {
    return (
      <div className="invoice-preview-empty">
        <FiEye />
        <p>Invoice preview is unavailable</p>
      </div>
    );
  }

  // Select Invoice Template
  const selectedTemplate =
    templates[invoice.template] ?? templates.classic;

  const Template = selectedTemplate.component;
  const paperSize = invoice.paperSize ?? "A4";

  return (
    <aside className="invoice-preview">
      {/* Preview Header */}
      <header className="invoice-preview-header">
        <div className="invoice-preview-heading">
          <FiEye />
          <h3>Live Preview</h3>
        </div>

        <div className="invoice-preview-settings">
          <span>{selectedTemplate.name}</span>
          <span>{paperSize}</span>
        </div>
      </header>

      {/* Calculation Error */}
      {calculationError ? (
        <p className="invoice-preview-error" role="alert">
          {calculationError}
        </p>
      ) : null}

      {/* Invoice Document */}
      <div className="invoice-preview-stage">
        <div className={`invoice-preview-paper paper-${paperSize}`}>
          <Template
            invoice={invoice}
            business={business}
            items={items}
            totals={totals}
          />
        </div>
      </div>

      {/* Preview Footer */}
      <footer className="invoice-preview-footer">
        Preview updates automatically as you edit.
      </footer>
    </aside>
  );
}

export default InvoicePreview;