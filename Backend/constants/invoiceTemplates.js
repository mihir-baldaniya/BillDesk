// Invoice Template Configuration

const invoiceTemplates = [
  // Classic Template
  {
    key: "classic",
    name: "Classic",
    description: "Traditional and professional invoice layout.",

    layout: {
      header: "split",
      businessDetails: "left",
      clientDetails: "stacked",
      itemTable: "striped",
      totals: "right",
      payment: "bottom",
    },

    theme: {
      primary: "#071E39",
      secondary: "#7CA9C2",
      background: "#FFFFFF",
      text: "#101B36",
      muted: "#64748B",
      border: "#DCE6ED",
      tableBackground: "#F1F5F9",
    },

    typography: {
      fontFamily: "Inter",
      headingWeight: 700,
      bodyWeight: 400,
    },
  },

  // Modern Template
  {
    key: "modern",
    name: "Modern",
    description: "Modern layout with cards and bold typography.",

    layout: {
      header: "banner",
      businessDetails: "right",
      clientDetails: "cards",
      itemTable: "rounded",
      totals: "full-width",
      payment: "card",
    },

    theme: {
      primary: "#326D88",
      secondary: "#7CA9C2",
      background: "#FFFFFF",
      text: "#071E39",
      muted: "#64748B",
      border: "#DCE6ED",
      tableBackground: "#EAF2F7",
    },

    typography: {
      fontFamily: "Inter",
      headingWeight: 800,
      bodyWeight: 400,
    },
  },

  // Minimal Template
  {
    key: "minimal",
    name: "Minimal",
    description: "Clean typography with a minimal document layout.",

    layout: {
      header: "simple",
      businessDetails: "left",
      clientDetails: "side-by-side",
      itemTable: "borderless",
      totals: "plain",
      payment: "inline",
    },

    theme: {
      primary: "#101B36",
      secondary: "#64748B",
      background: "#FFFFFF",
      text: "#101B36",
      muted: "#94A3B8",
      border: "#E2E8F0",
      tableBackground: "#FFFFFF",
    },

    typography: {
      fontFamily: "Inter",
      headingWeight: 500,
      bodyWeight: 400,
    },
  },

  // Corporate Template
  {
    key: "corporate",
    name: "Corporate",
    description: "Structured invoice for professional businesses.",

    layout: {
      header: "formal",
      businessDetails: "structured",
      clientDetails: "grid",
      itemTable: "bordered",
      totals: "boxed",
      payment: "structured",
    },

    theme: {
      primary: "#071E39",
      secondary: "#426A87",
      background: "#FFFFFF",
      text: "#101B36",
      muted: "#64748B",
      border: "#B8CAD7",
      tableBackground: "#F0F4F8",
    },

    typography: {
      fontFamily: "Inter",
      headingWeight: 700,
      bodyWeight: 400,
    },
  },

  // Elegant Template
  {
    key: "elegant",
    name: "Elegant",
    description: "Premium centered layout with refined typography.",

    layout: {
      header: "centered",
      businessDetails: "centered",
      clientDetails: "editorial",
      itemTable: "fine-lines",
      totals: "signature",
      payment: "footer",
    },

    theme: {
      primary: "#294861",
      secondary: "#7CA9C2",
      background: "#FFFFFF",
      text: "#071E39",
      muted: "#64748B",
      border: "#CFDDE6",
      tableBackground: "#FFFFFF",
    },

    typography: {
      fontFamily: "Georgia",
      headingWeight: 600,
      bodyWeight: 400,
    },
  },
];

// Default Invoice Template

const defaultInvoiceTemplate = "classic";

// Available Template Keys

const invoiceTemplateKeys = invoiceTemplates.map(
  (template) => template.key,
);

// Export Invoice Template Configuration

module.exports = {
  invoiceTemplates,
  invoiceTemplateKeys,
  defaultInvoiceTemplate,
};