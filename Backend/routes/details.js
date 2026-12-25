const express = require("express");
const route = express.Router();
const verifyToken = require("../middleware/verifyToken");
const uploadBusinessImages = require("../middleware/upload");
const {
  handleDetailsInsert,
  handleDetailsGet,
  handleDetailsUpdate,
  handleDetailsStatus,
  handleInvoiceOptions,
} = require("../controllers/details");

// POST - Create Business Details
route.post("/", verifyToken, uploadBusinessImages, handleDetailsInsert);

// GET - Business Details
route.get("/", verifyToken, handleDetailsGet);

// PUT - Update Business Details
route.put("/", verifyToken, uploadBusinessImages, handleDetailsUpdate);

// GET - Business Setup Status
route.get("/status", verifyToken, handleDetailsStatus);

// GET - Invoice Options , Dropdown
route.get("/options", verifyToken, handleInvoiceOptions);

module.exports = route;
