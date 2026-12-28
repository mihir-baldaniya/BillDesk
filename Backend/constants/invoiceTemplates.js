// Invoice Template Configuration
const invoiceTemplates = [
  // Classic - Traditional Business Invoice
  {
    key: "classic",
    name: "Classic",
    description: "Traditional business invoice with simple horizontal borders.",
    layout: {
      header: "split",
      businessDetails: "left",
      clientDetails: "stacked",
      itemTable: "horizontal",
      totals: "right",
      payment: "bottom",
    },
    theme: {
      primary: "#111111",
      secondary: "#444444",
      background: "#FFFFFF",
      text: "#111111",
      muted: "#666666",
      border: "#CCCCCC",
      tableBackground: "#FFFFFF",
    },
    typography: {
      fontFamily: "Arial",
      headingWeight: 700,
      bodyWeight: 400,
    },
  },

  // Modern - Professional Business Invoice
  {
    key: "modern",
    name: "Modern",
    description: "Professional invoice with bold headings and clean spacing.",
    layout: {
      header: "large-title",
      businessDetails: "left",
      clientDetails: "side-by-side",
      itemTable: "horizontal",
      totals: "right",
      payment: "bottom",
    },
    theme: {
      primary: "#111111",
      secondary: "#333333",
      background: "#FFFFFF",
      text: "#111111",
      muted: "#666666",
      border: "#BBBBBB",
      tableBackground: "#F5F5F5",
    },
    typography: {
      fontFamily: "Inter",
      headingWeight: 700,
      bodyWeight: 400,
    },
  },

  // Minimal - Simple Print-Friendly Invoice
  {
    key: "minimal",
    name: "Minimal",
    description: "Minimal invoice with clean typography and generous spacing.",
    layout: {
      header: "simple",
      businessDetails: "left",
      clientDetails: "side-by-side",
      itemTable: "borderless",
      totals: "plain",
      payment: "inline",
    },
    theme: {
      primary: "#111111",
      secondary: "#333333",
      background: "#FFFFFF",
      text: "#111111",
      muted: "#666666",
      border: "#DDDDDD",
      tableBackground: "#FFFFFF",
    },
    typography: {
      fontFamily: "Arial",
      headingWeight: 500,
      bodyWeight: 400,
    },
  },

  // Corporate - Structured Commercial Invoice
  {
    key: "corporate",
    name: "Corporate",
    description: "Structured commercial invoice with bordered information sections.",
    layout: {
      header: "formal",
      businessDetails: "structured",
      clientDetails: "grid",
      itemTable: "bordered",
      totals: "boxed",
      payment: "structured",
    },
    theme: {
      primary: "#000000",
      secondary: "#333333",
      background: "#FFFFFF",
      text: "#111111",
      muted: "#555555",
      border: "#999999",
      tableBackground: "#F5F5F5",
    },
    typography: {
      fontFamily: "Arial",
      headingWeight: 700,
      bodyWeight: 400,
    },
  },

  // Plain - Traditional Text-Based Invoice
  {
    key: "plain",
    name: "Plain",
    description: "Simple text-based invoice with aligned numbers and thin separators.",
    layout: {
      header: "split",
      businessDetails: "left",
      clientDetails: "stacked",
      itemTable: "text",
      totals: "right",
      payment: "bottom",
    },
    theme: {
      primary: "#000000",
      secondary: "#333333",
      background: "#FFFFFF",
      text: "#111111",
      muted: "#555555",
      border: "#999999",
      tableBackground: "#FFFFFF",
    },
    typography: {
      fontFamily: "Courier New",
      headingWeight: 600,
      bodyWeight: 400,
    },
  },
];

// Default Template
const defaultInvoiceTemplate = "classic";

// Templates Available for New Invoices
const selectableInvoiceTemplateKeys = invoiceTemplates.map(
  (template) => template.key,
);

// Supported Templates Including Previously Saved Invoices
const invoiceTemplateKeys = [
  ...selectableInvoiceTemplateKeys,
  "elegant",
];

// Export Configuration
module.exports = {
  invoiceTemplates,
  invoiceTemplateKeys,
  selectableInvoiceTemplateKeys,
  defaultInvoiceTemplate,
};