// Item Unit Options
const units = [
  { code: "pcs", name: "Pieces" },
  { code: "nos", name: "Numbers" },
  { code: "kg", name: "Kilogram" },
  { code: "g", name: "Gram" },
  { code: "ltr", name: "Litre" },
  { code: "ml", name: "Millilitre" },
  { code: "m", name: "Metre" },
  { code: "cm", name: "Centimetre" },
  { code: "ft", name: "Foot" },
  { code: "box", name: "Box" },
  { code: "pkt", name: "Packet" },
  { code: "pair", name: "Pair" },
  { code: "dz", name: "Dozen" },
  { code: "hr", name: "Hour" },
  { code: "day", name: "Day" },
  { code: "month", name: "Month" },
  { code: "year", name: "Year" },
  { code: "service", name: "Service" },
  { code: "custom", name: "Custom Unit" },
];

// Pagination Options
const pageLimits = [5, 10, 15];
// Default Item Settings
const DEFAULT_UNIT = "pcs";
const DEFAULT_TAX_RATE = 0;
const DEFAULT_PAGE_LIMIT = 10;
const MAX_IMAGE_SIZE = 1024 * 1024;

// Export
module.exports = {
  units,
  pageLimits,
  DEFAULT_UNIT,
  DEFAULT_TAX_RATE,
  DEFAULT_PAGE_LIMIT,
  MAX_IMAGE_SIZE,
};