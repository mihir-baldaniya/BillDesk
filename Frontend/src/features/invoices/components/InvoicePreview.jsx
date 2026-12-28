// Imports
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiEye } from "react-icons/fi";

// Invoice Templates
import ClassicTemplate from "../templates/ClassicTemplate";
import ModernTemplate from "../templates/ModernTemplate";
import MinimalTemplate from "../templates/MinimalTemplate";
import CorporateTemplate from "../templates/CorporateTemplate";
import ElegantTemplate from "../templates/ElegantTemplate";
import PlainTemplate from "../templates/PlainTemplate";
import ThermalTemplate from "../templates/ThermalTemplate";

// Styles
import "../styles/InvoicePreview.css";

// Desktop Media Query
const DESKTOP_QUERY =
  "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

// Available Invoice Templates
const templates = {
  classic: { name: "Classic", component: ClassicTemplate },
  modern: { name: "Modern", component: ModernTemplate },
  minimal: { name: "Minimal", component: MinimalTemplate },
  corporate: { name: "Corporate", component: CorporateTemplate },
  elegant: { name: "Elegant", component: ElegantTemplate },
  plain: { name: "Plain", component: PlainTemplate },
  thermal: { name: "Thermal", component: ThermalTemplate },
};

// Get Invoice Layout
function getLayout(invoice) {
  if (invoice.documentLayout) {
    return invoice.documentLayout;
  }

  return ["58mm", "80mm"].includes(invoice.paperSize) ? "long" : "a4";
}

// Select Template Based on Invoice Layout
function getTemplate(invoice, layout) {
  if (layout === "long") return templates.thermal;
  if (layout === "mobile") return templates.plain;

  return templates[invoice.template] ?? templates.classic;
}

// Get Invoice Paper Class
function getPaperClass(layout, paperSize) {
  if (layout === "long") {
    return paperSize === "58mm" ? "thermal-58" : "thermal-80";
  }

  return layout;
}

// Automatically Resize Invoice Document
function PreviewPaper({
  Template,
  invoice,
  business,
  items,
  totals,
  layout,
  paperClass,
  desktopOnly,
}) {
  const workspaceRef = useRef(null);
  const paperRef = useRef(null);

  const [frame, setFrame] = useState({
    width: 0,
    height: 0,
    scale: 1,
  });

// Fit Invoice Based on Available Width
useLayoutEffect(() => {
  if (!desktopOnly) return;

  const workspace = workspaceRef.current;
  const paper = paperRef.current;

  function resizePreview() {
    const paperWidth = paper.offsetWidth;
    const paperHeight = paper.offsetHeight;

    if (!paperWidth) return;
    if (!paperHeight) return;

    const availableWidth = Math.max(1, workspace.clientWidth - 24);

    // Scale Invoice According to Selected Layout
    const scale =
      layout === "full"
        ? availableWidth / paperWidth
        : Math.min(1, availableWidth / paperWidth);

    // Update Preview Dimensions
    setFrame({
      width: Math.ceil(paperWidth * scale),
      height: Math.ceil(paperHeight * scale),
      scale,
    });
  }

  resizePreview();

  // Detect Invoice and Workspace Size Changes
  const observer = new ResizeObserver(resizePreview);

  observer.observe(workspace);
  observer.observe(paper);

  return () => observer.disconnect();
}, [layout, paperClass, desktopOnly]);
  return (
    <div className="invoice-preview-workspace" ref={workspaceRef}>
      <div
        className="invoice-preview-frame"
        style={
          desktopOnly
            ? { width: frame.width, height: frame.height }
            : undefined
        }
      >
        <div
          ref={paperRef}
          className={`invoice-preview-paper invoice-preview-${paperClass}`}
          style={
            desktopOnly
              ? { transform: `scale(${frame.scale})` }
              : undefined
          }
        >
          <Template
            invoice={invoice}
            business={business}
            items={items}
            totals={totals}
            layout={layout}
          />
        </div>
      </div>
    </div>
  );
}

// Invoice Live Preview
function InvoicePreview({
  invoice,
  business = {},
  items = [],
  totals = {},
  calculationError = "",
  error = "",
  desktopOnly = true,
}) {
  // Desktop Screen State
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia(DESKTOP_QUERY).matches,
  );

  // Detect Screen Size Changes
  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_QUERY);

    function handleScreenChange() {
      setIsDesktop(mediaQuery.matches);
    }

    mediaQuery.addEventListener("change", handleScreenChange);

    return () => {
      mediaQuery.removeEventListener("change", handleScreenChange);
    };
  }, []);

  // Hide Live Preview on Mobile and Tablet
  if (desktopOnly) {
    if (!isDesktop) return null;
  }

  // Check Invoice Information
  if (!invoice) return null;

  // Get Selected Layout and Template
  const layout = getLayout(invoice);
  const paperSize = invoice.paperSize ?? "A4";
  const selectedTemplate = getTemplate(invoice, layout);
  const Template = selectedTemplate.component;
  const paperClass = getPaperClass(layout, paperSize);

  // Show Selected Document Size
  const sizeLabel = layout === "long" ? paperSize : layout.toUpperCase();

  // Handle Calculation Error
  const previewError = error ? error : calculationError;

  // Preview Container Class
  const previewClass = desktopOnly
    ? "invoice-live-preview invoice-live-preview-desktop"
    : "invoice-live-preview";

  return (
    <aside className={previewClass}>
      {/* Preview Header */}
      <header className="invoice-preview-header">
        <div className="invoice-preview-heading">
          <FiEye size={17} />
          <h3>{desktopOnly ? "Live Preview" : "Invoice Preview"}</h3>
        </div>

        {/* Template and Paper Size */}
        <div className="invoice-preview-labels">
          <span>{selectedTemplate.name}</span>
          <span>{sizeLabel}</span>
        </div>
      </header>

      {/* Invoice Document */}
      {previewError ? (
        <p className="invoice-preview-error" role="alert">
          {previewError}
        </p>
      ) : (
        <PreviewPaper
          Template={Template}
          invoice={invoice}
          business={business}
          items={items}
          totals={totals}
          layout={layout}
          paperClass={paperClass}
          desktopOnly={desktopOnly}
        />
      )}
    </aside>
  );
}

export default InvoicePreview;