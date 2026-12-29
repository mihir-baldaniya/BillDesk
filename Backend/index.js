const express = require("express");
const app = express();
const cors = require("cors");
const path = require("path");
const helmet = require("helmet");

require("dotenv").config();
const dbConnect = require("./config/dbConnect");

// Import Models
const Details = require("./models/Details");
const Invoice = require("./models/Invoice");

// Import Routes
const userRoute = require("./routes/user");
const detailsRoute = require("./routes/details");
const itemsRoute = require("./routes/items");
const clientRoute = require("./routes/client");
const expenseRoute = require("./routes/expense");
const supportRoute = require("./routes/support");
const invoiceRoute = require("./routes/invoice");
const dashboardRoute = require("./routes/dashboard");
const reportsRoute = require("./routes/reports");
const inventoryRoute = require("./routes/inventory");

// Server Configuration
app.use(express.json());
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL }));

// Serve Uploaded Files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Routes
app.use("/user", userRoute);
app.use("/details", detailsRoute);
app.use("/items", itemsRoute);
app.use("/client", clientRoute);
app.use("/expense", expenseRoute);
app.use("/support", supportRoute);
app.use("/invoice", invoiceRoute);
app.use("/dashboard", dashboardRoute);
app.use("/reports", reportsRoute);
app.use("/inventory", inventoryRoute);

// Database Connection and Server Start
dbConnect()
  .then(async () => {
    console.log("Database Connected");

    // Initialize Business Details Indexes
    await Details.createIndexes();

    // Initialize Invoice Indexes
    await Invoice.createIndexes();

    // Start Server After Database and Index Initialization
    app.listen(process.env.PORT, () => {
      console.log(`Server Started on Port ${process.env.PORT}`);
    });
  })
  .catch((error) => {
    console.log("Server Startup Failed:", error.message);
    process.exit(1);
  });