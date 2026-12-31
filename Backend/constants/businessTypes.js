// Business Categories and Dynamic Invoice Fields
const businessTypes = [
  {
    key: "grocery",
    name: "Grocery & Retail",
    clientLabel: "Customer",
    itemLabel: "Product",
    allowWalkIn: true,
    defaultUnit: "pcs",
    invoiceFields: [],
    itemFields: [
      { name: "barcode", label: "Barcode", type: "text" },
      { name: "productCode", label: "Product Code", type: "text" },
      { name: "weight", label: "Weight", type: "text" },
    ],
  },
  {
    key: "it-software",
    name: "IT & Software",
    clientLabel: "Client",
    itemLabel: "Service",
    allowWalkIn: false,
    defaultUnit: "hrs",
    invoiceFields: [
      { name: "projectName", label: "Project Name", type: "text" },
      { name: "servicePeriod", label: "Service Period", type: "text" },
    ],
    itemFields: [
      { name: "softwareName", label: "Software Name", type: "text" },
    ],
  },
  {
    key: "restaurant",
    name: "Restaurant & Café",
    clientLabel: "Customer",
    itemLabel: "Food Item",
    allowWalkIn: true,
    defaultUnit: "pcs",
    invoiceFields: [
      { name: "tableNumber", label: "Table Number", type: "text" },
      { name: "orderNumber", label: "Order Number", type: "text" },
      { name: "orderType", label: "Order Type", type: "text" },
    ],
    itemFields: [],
  },
  {
    key: "freelancer",
    name: "Freelancer",
    clientLabel: "Client",
    itemLabel: "Service",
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
    clientLabel: "Customer",
    itemLabel: "Product",
    allowWalkIn: false,
    defaultUnit: "box",
    invoiceFields: [
      {
        name: "purchaseOrder",
        label: "Purchase Order Number",
        type: "text",
      },
    ],
    itemFields: [
      { name: "productCode", label: "Product Code", type: "text" },
    ],
  },
  {
    key: "manufacturing",
    name: "Manufacturing",
    clientLabel: "Customer",
    itemLabel: "Product",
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
    clientLabel: "Client",
    itemLabel: "Material / Service",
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
    clientLabel: "Customer",
    itemLabel: "Product",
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
    clientLabel: "Customer",
    itemLabel: "Product",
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
    clientLabel: "Customer",
    itemLabel: "Transport Service",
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
    clientLabel: "Customer",
    itemLabel: "Service",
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
    key: "digital-agency",
    name: "Digital Agency",
    clientLabel: "Client",
    itemLabel: "Service",
    allowWalkIn: false,
    defaultUnit: "service",
    invoiceFields: [
      { name: "projectName", label: "Project Name", type: "text" },
      { name: "campaignName", label: "Campaign Name", type: "text" },
      { name: "servicePeriod", label: "Service Period", type: "text" },
    ],
    itemFields: [
      { name: "deliverables", label: "Deliverables", type: "textarea" },
    ],
  },
  {
    key: "marketing-agency",
    name: "Marketing Agency",
    clientLabel: "Client",
    itemLabel: "Service",
    allowWalkIn: false,
    defaultUnit: "service",
    invoiceFields: [
      { name: "campaignName", label: "Campaign Name", type: "text" },
      { name: "campaignPeriod", label: "Campaign Period", type: "text" },
    ],
    itemFields: [
      { name: "platform", label: "Marketing Platform", type: "text" },
    ],
  },
  {
    key: "consultancy",
    name: "Consultancy",
    clientLabel: "Client",
    itemLabel: "Consultation",
    allowWalkIn: false,
    defaultUnit: "hrs",
    invoiceFields: [
      { name: "consultationDate", label: "Consultation Date", type: "date" },
      { name: "referenceNumber", label: "Reference Number", type: "text" },
    ],
    itemFields: [
      { name: "consultationType", label: "Consultation Type", type: "text" },
      { name: "duration", label: "Duration", type: "text" },
    ],
  },
  {
    key: "tuition-coaching",
    name: "Tuition & Coaching Classes",
    clientLabel: "Student",
    itemLabel: "Fee",
    allowWalkIn: false,
    defaultUnit: "service",
    invoiceFields: [
      { name: "studentName", label: "Student Name", type: "text" },
      { name: "className", label: "Class Name", type: "text" },
      { name: "academicPeriod", label: "Academic Period", type: "text" },
    ],
    itemFields: [
      { name: "subject", label: "Subject", type: "text" },
      { name: "feeType", label: "Fee Type", type: "text" },
    ],
  },
  {
    key: "education",
    name: "Educational Institute",
    clientLabel: "Student",
    itemLabel: "Fee",
    allowWalkIn: false,
    defaultUnit: "service",
    invoiceFields: [
      { name: "studentName", label: "Student Name", type: "text" },
      { name: "enrollmentNumber", label: "Enrollment Number", type: "text" },
      { name: "courseName", label: "Course Name", type: "text" },
      { name: "academicYear", label: "Academic Year", type: "text" },
    ],
    itemFields: [
      { name: "feeType", label: "Fee Type", type: "text" },
    ],
  },
  {
    key: "rental",
    name: "Rental Business",
    clientLabel: "Tenant",
    itemLabel: "Rental Item",
    allowWalkIn: false,
    defaultUnit: "service",
    invoiceFields: [
      { name: "agreementNumber", label: "Agreement Number", type: "text" },
      { name: "rentalStartDate", label: "Rental Start Date", type: "date" },
      { name: "rentalEndDate", label: "Rental End Date", type: "date" },
    ],
    itemFields: [
      { name: "propertyName", label: "Property / Item Name", type: "text" },
      { name: "rentalPeriod", label: "Rental Period", type: "text" },
    ],
  },
  {
    key: "healthcare",
    name: "Healthcare Services",
    clientLabel: "Customer",
    itemLabel: "Service",
    allowWalkIn: true,
    defaultUnit: "service",
    invoiceFields: [
      { name: "appointmentDate", label: "Appointment Date", type: "date" },
      { name: "referenceNumber", label: "Reference Number", type: "text" },
    ],
    itemFields: [
      { name: "serviceCategory", label: "Service Category", type: "text" },
    ],
  },
  {
    key: "online-seller",
    name: "Online Seller",
    clientLabel: "Customer",
    itemLabel: "Product",
    allowWalkIn: false,
    defaultUnit: "pcs",
    invoiceFields: [
      { name: "orderNumber", label: "Order Number", type: "text" },
      { name: "salesChannel", label: "Sales Channel", type: "text" },
      { name: "trackingNumber", label: "Tracking Number", type: "text" },
    ],
    itemFields: [
      { name: "sku", label: "SKU", type: "text" },
      { name: "productCode", label: "Product Code", type: "text" },
    ],
  },
  {
    key: "trust-ngo",
    name: "Trust & NGO",
    clientLabel: "Donor",
    itemLabel: "Contribution",
    allowWalkIn: false,
    defaultUnit: "service",
    invoiceFields: [
      { name: "donationPurpose", label: "Donation Purpose", type: "text" },
      { name: "referenceNumber", label: "Reference Number", type: "text" },
    ],
    itemFields: [],
  },
  {
    key: "other",
    name: "Other Business",
    clientLabel: "Client",
    itemLabel: "Item",
    allowWalkIn: false,
    defaultUnit: "pcs",
    invoiceFields: [],
    itemFields: [],
  },
];

// Get Business Type Configuration
function getBusinessType(key) {
  return businessTypes.find((business) => business.key === key) || null;
}

// Export Business Categories
module.exports = {
  businessTypes,
  getBusinessType,
};