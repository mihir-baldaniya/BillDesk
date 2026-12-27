// Imports
const mongoose = require("mongoose");
require("dotenv").config();

// Connect to MongoDB Database
async function dbConnect() {
  return mongoose.connect(process.env.DATABASE_URL);
}

// Export Database Connection
module.exports = dbConnect;