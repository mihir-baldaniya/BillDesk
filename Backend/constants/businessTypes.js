// Business Categories and Dynamic Invoice Fields
const businessTypes = [
  {
    key: "grocery",
    name: "Grocery & Retail",
    allowWalkIn: true,
    defaultUnit: "pcs",
    invoiceFields: [],
    itemFields: [
      { name: "barcode", label: "Barcode", type: "text" },
    ],
  },
  {
    key: "it-software",
    name: "IT & Software",
    allowWalkIn: false,
    defaultUnit: "hrs",
    invoiceFields: [
      { name: "projectName", label: "Project Name", type: "text" },
      { name: "servicePeriod", label: "Service Period", type: "text" },
    ],
    itemFields: [],
  },
  {
    key: "restaurant",
    name: "Restaurant & Café",
    allowWalkIn: true,
    defaultUnit: "pcs",
    invoiceFields: [
      { name: "tableNumber", label: "Table Number", type: "text" },
      { name: "orderNumber", label: "Order Number", type: "text" },
    ],
    itemFields: [],
  },
  {
    key: "freelancer",
    name: "Freelancer",
    allowWalkIn: false,
    defaultUnit: "hrs",
    invoiceFields: [
      { name: "projectName", label: "Project Name", type: "text" },
      { name: "milestone", label: "Milestone", type: "text" },
    ],
    itemFields: [],
  },
  {
    key: "wholesale",
    name: "Wholesale & Distribution",
    allowWalkIn: false,
    defaultUnit: "box",
    invoiceFields: [
      {
        name: "purchaseOrder",
        label: "Purchase Order Number",
        type: "text",
      },
    ],
    itemFields: [],
  },
  {
    key: "manufacturing",
    name: "Manufacturing",
    allowWalkIn: false,
    defaultUnit: "pcs",
    invoiceFields: [],
    itemFields: [
      { name: "batchNumber", label: "Batch Number", type: "text" },
      { name: "productCode", label: "Product Code", type: "text" },
    ],
  },
  {
    key: "construction",
    name: "Construction",
    allowWalkIn: false,
    defaultUnit: "pcs",
    invoiceFields: [
      { name: "projectName", label: "Project Name", type: "text" },
      { name: "siteAddress", label: "Site Address", type: "textarea" },
    ],
    itemFields: [],
  },
  {
    key: "clothing",
    name: "Clothing & Fashion",
    allowWalkIn: true,
    defaultUnit: "pcs",
    invoiceFields: [],
    itemFields: [
      { name: "size", label: "Size", type: "text" },
      { name: "color", label: "Colour", type: "text" },
      { name: "sku", label: "SKU", type: "text" },
    ],
  },
  {
    key: "electronics",
    name: "Electronics",
    allowWalkIn: true,
    defaultUnit: "pcs",
    invoiceFields: [],
    itemFields: [
      { name: "modelNumber", label: "Model Number", type: "text" },
      { name: "serialNumber", label: "Serial Number", type: "text" },
      { name: "warranty", label: "Warranty", type: "text" },
    ],
  },
  {
    key: "transport",
    name: "Transport & Logistics",
    allowWalkIn: false,
    defaultUnit: "trip",
    invoiceFields: [
      { name: "vehicleNumber", label: "Vehicle Number", type: "text" },
      { name: "pickupLocation", label: "Pickup Location", type: "text" },
      { name: "deliveryLocation", label: "Delivery Location", type: "text" },
    ],
    itemFields: [],
  },
  {
    key: "professional-services",
    name: "Salon & Professional Services",
    allowWalkIn: true,
    defaultUnit: "service",
    invoiceFields: [
      { name: "appointmentDate", label: "Appointment Date", type: "date" },
    ],
    itemFields: [
      { name: "duration", label: "Duration", type: "text" },
    ],
  },
  {
    key: "other",
    name: "Other Business",
    allowWalkIn: false,
    defaultUnit: "pcs",
    invoiceFields: [],
    itemFields: [],
  },
];
// Get Business Type Configuration
function getBusinessType(key) {
  if (typeof key !== "string") return null;
  return (
    businessTypes.find(
      (business) => business.key === key.trim(),
    ) || null
  );
}
// Export Business Categories
module.exports = {
  businessTypes,
  getBusinessType,
};