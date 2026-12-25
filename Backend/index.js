const express = require("express");
const app = express();
require("dotenv").config();

const cors = require("cors");
const path = require("path");
const helmet = require("helmet");

// Database Connection
const dbConnect = require("./config/dbConnect");

// Import Model
const Details = require("./models/Details");

// Import Routes
const userRoute = require("./routes/user");
const detailsRoute = require("./routes/details");
const itemsRoute = require("./routes/items");
const clientRoute = require("./routes/client");
const expenseRoute = require("./routes/expense");
const supportRoute = require("./routes/support"); // for mail 

// Server Configuration
app.use(express.json());
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL }));

// Serve Uploaded Files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/user", userRoute);
app.use("/details", detailsRoute);
app.use("/items", itemsRoute);
app.use("/client", clientRoute);
app.use("/expense", expenseRoute);
app.use("/support", supportRoute); // for mail 


// Database Connection and Server Start
dbConnect()
  .then(async () => {
    console.log("Database Connected");

    // Initialize Business Details Indexes
    await Details.createIndexes(); //Server start hone se pehle business details collection ke required indexes ready ho jayenge.

    app.listen(process.env.PORT, () => {
      console.log(`Server Started on Port ${process.env.PORT}`);
    });
  })
  .catch((error) => {
    console.log("Server Startup Failed:", error.message);
    process.exit(1);
  });