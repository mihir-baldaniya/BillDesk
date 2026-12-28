// Imports
import { renderToStaticMarkup } from "react-dom/server";

// Invoice Templates
import ClassicTemplate from "../templates/ClassicTemplate";
import ModernTemplate from "../templates/ModernTemplate";
import MinimalTemplate from "../templates/MinimalTemplate";
import CorporateTemplate from "../templates/CorporateTemplate";
import ElegantTemplate from "../templates/ElegantTemplate";
import PlainTemplate from "../templates/PlainTemplate";
import ThermalTemplate from "../templates/ThermalTemplate";

// Available Invoice Templates
const templates = {
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
  corporate: CorporateTemplate,
  elegant: ElegantTemplate,
  plain: PlainTemplate,
};

// Select Invoice Template
function getTemplate(invoice) {
  if (["58mm", "80mm"].includes(invoice.paperSize)) {
    return ThermalTemplate;
  }

  if (invoice.documentLayout === "mobile") {
    return PlainTemplate;
  }

  return templates[invoice.template] ?? ClassicTemplate;
}

// Render Invoice as HTML
export function renderInvoice(invoice) {
  const Template = getTemplate(invoice);

  // Prepare Saved Business Information
  const business = {
    ...invoice.businessInfo,
    ...invoice.paymentInfo,
    signature: invoice.signature,
    documentLabel: invoice.documentLabel,
  };

  // Prepare Invoice Items
  const items = (invoice.items ?? []).map((item) => ({
    ...item,
    lineTotal: item.totalAmount,
  }));

  // Prepare Invoice Totals
  const totals = {
    ...invoice.totals,
    discount: invoice.totals.discountAmount,
    cgst: invoice.totals.cgstAmount,
    sgst: invoice.totals.sgstAmount,
    igst: invoice.totals.igstAmount,
    total: invoice.totals.totalAmount,
  };

  // Convert Selected Template into HTML
  return renderToStaticMarkup(
    <Template
      invoice={invoice}
      business={business}
      items={items}
      totals={totals}
    />,
  );
}