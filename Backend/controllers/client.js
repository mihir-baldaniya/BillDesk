const Client = require("../models/Client");

const {
  encryptData,
  decryptData,
} = require("../utils/encryption");

// Normalize Phone Number
function normalizePhone(value, country) {
  let phone = value.replace(/[\s()-]/g, "");

  if (country.toLowerCase() === "india") {
    if (/^\d{10}$/.test(phone)) {
      phone = `+91${phone}`;
    } else if (/^91\d{10}$/.test(phone)) {
      phone = `+${phone}`;
    }
  }

  return phone;
}

// Validate and Prepare Client Data
function prepareClientData(body) {
  const {
    name = "",
    phone = "",
    email = "",
    businessName = "",
    address = "",
    city = "",
    state = "",
    country = "India",
    gstNumber = "",
  } = body;

  const fields = [
    name,
    phone,
    email,
    businessName,
    address,
    city,
    state,
    country,
    gstNumber,
  ];

  // Validate Input Fields
  if (fields.some((value) => typeof value !== "string")) {
    return { error: "Invalid client information" };
  }

  const clientCountry = country.trim() || "India";
  const clientPhone = normalizePhone(phone, clientCountry);
  const clientEmail = email.trim().toLowerCase();

  if (!name.trim() || !clientPhone) {
    return { error: "Name and phone number are required" };
  }

  if (!/^\+[1-9]\d{6,14}$/.test(clientPhone)) {
    return { error: "Please enter a valid phone number" };
  }

  if (clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    return { error: "Please enter a valid email address" };
  }

  // Encrypt Private Information
  return {
    phone: clientPhone,

    data: {
      name: name.trim(),
      phone: encryptData(clientPhone),
      email: encryptData(clientEmail),
      businessName: businessName.trim(),
      gstNumber: encryptData(gstNumber.trim().toUpperCase()),
      address: encryptData(address.trim()),
      city: city.trim(),
      state: state.trim(),
      country: clientCountry,
    },
  };
}

// Check Duplicate Phone Number
async function checkDuplicatePhone(userId, phone, clientId) {
  const filter = { userId };

  if (clientId) {
    filter._id = { $ne: clientId };
  }

  const clients = await Client.find(filter)
    .select("phone")
    .lean();

  const result = clients.some(
    (client) => decryptData(client.phone) === phone,
  );

  return result;
}

// Get All Clients
async function handleClientGetAll(req, resp) {
  try {
    const userId = req.user.id;

    let page = Number(req.query.page);
    let limit = Number(req.query.limit);

    const search = String(req.query.search || "")
      .trim()
      .toLowerCase();

    // Pagination Settings
    if (!Number.isSafeInteger(page) || page < 1) {
      page = 1;
    }

    if (![5, 10, 15].includes(limit)) {
      limit = 10;
    }

    // Fetch User Clients
    const result = await Client.find({ userId })
      .select(
        "name phone email businessName gstNumber address city state country",
      )
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    // Decrypt Client Information
    let clients = result.map((client) => ({
      ...client,
      phone: decryptData(client.phone),
      email: decryptData(client.email),
      gstNumber: decryptData(client.gstNumber),
      address: decryptData(client.address),
    }));

    // Search Clients
    if (search) {
      const phoneSearch = search.replace(/[\s()-]/g, "");

      clients = clients.filter((client) =>
        [
          client.name,
          client.email,
          client.businessName,
          client.city,
          client.gstNumber,
        ].some((value) =>
          String(value || "").toLowerCase().includes(search),
        ) || (
          phoneSearch &&
          client.phone.includes(phoneSearch)
        ),
      );
    }

    // Calculate Pagination
    const totalItems = clients.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    page = Math.min(page, totalPages);

    const skip = (page - 1) * limit;
    const paginatedClients = clients.slice(skip, skip + limit);

    resp.set("Cache-Control", "no-store");

    return resp.status(200).json({
      status: true,
      message: "Clients fetched successfully",
      data: paginatedClients,
      pagination: {
        currentPage: page,
        limit: limit,
        totalItems: totalItems,
        totalPages: totalPages,
      },
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to fetch clients",
    });
  }
}

// Insert Client
async function handleClientInsert(req, resp) {
  try {
    const userId = req.user.id;

    const { data, phone, error } = prepareClientData(req.body || {});

    if (error) {
      return resp.status(400).json({
        status: false,
        message: error,
      });
    }

    // Check Duplicate Client
    const existingClient = await checkDuplicatePhone(userId, phone);

    if (existingClient) {
      return resp.status(409).json({
        status: false,
        message: "Client with this phone number already exists",
      });
    }

    // Create Client
    await Client.create({
      ...data,
      userId,
    });

    return resp.status(201).json({
      status: true,
      message: "Client added successfully",
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to add client",
    });
  }
}

// Update Client
async function handleClientUpdate(req, resp) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return resp.status(400).json({
        status: false,
        message: "Invalid client ID",
      });
    }

    const { data, phone, error } = prepareClientData(req.body || {});

    if (error) {
      return resp.status(400).json({
        status: false,
        message: error,
      });
    }

    // Check Duplicate Client
    const existingClient = await checkDuplicatePhone(
      userId,
      phone,
      id,
    );

    if (existingClient) {
      return resp.status(409).json({
        status: false,
        message: "Client with this phone number already exists",
      });
    }

    // Update Client
    const result = await Client.findOneAndUpdate(
      { _id: id, userId },
      data,
      { runValidators: true },
    );

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Client not found",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Client updated successfully",
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to update client",
    });
  }
}

// Delete Client
async function handleClientDelete(req, resp) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return resp.status(400).json({
        status: false,
        message: "Invalid client ID",
      });
    }

    // Delete Client
    const result = await Client.findOneAndDelete({
      _id: id,
      userId,
    });

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Client not found",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Client deleted successfully",
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to delete client",
    });
  }
}

module.exports = {
  handleClientGetAll,
  handleClientInsert,
  handleClientUpdate,
  handleClientDelete,
};