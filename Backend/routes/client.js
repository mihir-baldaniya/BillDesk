const express = require("express");
const route = express.Router();

const verifyToken = require("../middleware/verifyToken");

const {
  handleClientGetAll,
  handleClientInsert,
  handleClientUpdate,
  handleClientDelete,
} = require("../controllers/client");

// Protect Client Routes
route.use(verifyToken);

// Client Routes
route.get("/", handleClientGetAll);
route.post("/", handleClientInsert);
route.put("/:id", handleClientUpdate);
route.delete("/:id", handleClientDelete);

module.exports = route;