const mongoose = require("mongoose");
require('dotenv').config()

async function dbConnect() {
  return mongoose.connect(process.env.DATABASE_URL);
}

module.exports = dbConnect;
