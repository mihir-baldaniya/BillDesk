const mongoose = require("mongoose");

// Client Schema
const clientSchema = new mongoose.Schema(
  {
    // Account Owner
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Personal Information
    name: {
      type: String,
      required: [true, "Client name is required"],
      trim: true,
    },

    phone: {
      type: String,
      required: [true, "Phone number is required"],
    },

    email: {
      type: String,
      default: "",
    },

    // Business Information
    businessName: {
      type: String,
      trim: true,
      default: "",
    },

    gstNumber: {
      type: String,
      default: "",
    },

    // Address Information
    address: {
      type: String,
      default: "",
    },

    city: {
      type: String,
      trim: true,
      default: "",
    },

    state: {
      type: String,
      trim: true,
      default: "",
    },

    country: {
      type: String,
      trim: true,
      default: "India",
    },
  },
  {
    collection: "client",
    timestamps: true,
  },
);

// Optimize Client Listing
clientSchema.index({ userId: 1, createdAt: -1, _id: -1 });

// Export Client Model
const Client = mongoose.model("Client", clientSchema);

module.exports = Client;