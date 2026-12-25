const express = require("express");
const route = express.Router();

const verifyToken = require("../middleware/verifyToken");
const itemUpload = require("../middleware/itemUpload");

const {
  handleItemInsert,
  handleItemGetAll,
  handleItemGetSingle,
  handleItemUpdate,
  handleItemDelete,
  handleItemOptions,
} = require("../controllers/items");

// Protect All Item Routes
route.use(verifyToken);

// Item Routes
route.get("/options", handleItemOptions);
route.get("/", handleItemGetAll);
route.get("/:id", handleItemGetSingle);

route.post("/", itemUpload, handleItemInsert);
route.put("/:id", itemUpload, handleItemUpdate);
route.delete("/:id", handleItemDelete);

module.exports = route;