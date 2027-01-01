// Imports
const express = require("express");
const cors = require("cors");
const path = require("path");
const helmet = require("helmet");

require("dotenv").config();

const app = express();
const dbConnect = require("./config/dbConnect");

const { apiLimiter } = require("./middleware/apiLimiter");

// Import Models
const User = require("./models/User");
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
const currencyRoute = require("./routes/currency");

// Server Configuration
const PORT = Number(process.env.PORT || 3000);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("Invalid server port");
}

// Allowed Frontend Origins
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
  .map((origin) => {
    const url = new URL(origin);

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      throw new Error("Invalid frontend origin");
    }

    return url.origin;
  });

if (!allowedOrigins.length) {
  throw new Error("FRONTEND_URL is required");
}

// Server Security
app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: allowedOrigins,
  })
);

// Global Rate Limiting
app.use(apiLimiter);

// Request Body Configuration
app.use(
  express.json({
    limit: "100kb",
  })
);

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
app.use("/currency", currencyRoute);

// Handle Unknown API Routes
app.use((req, resp) => {
  return resp.status(404).json({
    status: false,
    message: "API endpoint not found",
  });
});

// Global Error Handling
app.use((error, req, resp, next) => {
  if (resp.headersSent) {
    return next(error);
  }

  resp.set("Cache-Control", "no-store");

  if (error.type === "entity.too.large") {
    return resp.status(413).json({
      status: false,
      message: "Request body is too large",
    });
  }

  if (
    ["entity.parse.failed", "request.aborted", "request.size.invalid"].includes(
      error.type
    )
  ) {
    return resp.status(400).json({
      status: false,
      message: "Invalid request body",
    });
  }

  if (["encoding.unsupported", "charset.unsupported"].includes(error.type)) {
    return resp.status(415).json({
      status: false,
      message: "Unsupported request encoding",
    });
  }

  console.error("Unexpected server error");

  return resp.status(500).json({
    status: false,
    message: "Internal server error",
  });
});

// Database Connection and Server Start
dbConnect()
  .then(async () => {
    console.log("Database Connected");

    // Initialize Database Indexes
    await User.createIndexes();
    await Details.createIndexes();
    await Invoice.createIndexes();

    // Start Server
    const server = app.listen(PORT, () => {
      console.log(`Server Started on Port ${PORT}`);
    });

    server.on("error", () => {
      console.error("Unable to start server");
      process.exit(1);
    });
  })
  .catch(() => {
    console.error("Server startup failed");
    process.exit(1);
  });
