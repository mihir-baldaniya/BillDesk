const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const admin = require("../config/firebaseAdmin");
const sendWelcomeEmail = require("../services/welcomeEmailService");
require("dotenv").config();

// Generate JWT Token
function generateToken(user) {
  return jwt.sign({ id: user._id }, process.env.PRIVATE_KEY, {
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
    algorithm: "HS256",
  });
}

// Return Public User Details
function getUserData(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
  };
}

// Validate Password
function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.trim().length > 0 &&
    password.length >= 8 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

// Register User
async function handleRegister(req, resp) {
  try {
    const { name, email, password } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
      return resp.status(400).json({
        status: false,
        message: "Name is required",
      });
    }

    if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return resp.status(400).json({
        status: false,
        message: "Please enter a valid email",
      });
    }

    if (!isValidPassword(password)) {
      return resp.status(400).json({
        status: false,
        message: "Password must be at least 8 characters and maximum 72 bytes",
      });
    }

    const userEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: userEmail });

    if (existingUser) {
      return resp.status(409).json({
        status: false,
        message: "Email already registered",
      });
    }

    // Hash Password and Create User
    const hashPassword = await bcrypt.hash(password, 12);

    // Create New User
    const result = await User.create({
      name,
      email,
      password: hashPassword,
      authProvider: "local",
    });

    // Send Welcome Email
    void sendWelcomeEmail(result);

    return resp.status(201).json({
      status: true,
      message: "User registered successfully",
      token: generateToken(result),
      data: getUserData(result),
    });
  } catch (error) {
    if (error.code === 11000) {
      return resp.status(409).json({
        status: false,
        message: "Account already exists",
      });
    }

    return resp.status(500).json({
      status: false,
      message: "Unable to register user",
    });
  }
}

// Login User
async function handleLogin(req, resp) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password.trim() ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return resp.status(400).json({
        status: false,
        message: "Valid email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user || !user.password) {
      return resp.status(401).json({
        status: false,
        message: "Invalid email or password",
      });
    }

    // Verify Password
    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
      return resp.status(401).json({
        status: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return resp.status(403).json({
        status: false,
        message: "Your account is deactivated",
      });
    }

    const token = generateToken(user);

    return resp.status(200).json({
      status: true,
      message: "Login successful",
      token: token,
      data: getUserData(user),
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to login",
    });
  }
}

// Google Register and Login
async function handleGoogleLogin(req, resp) {
  try {
    const { uid, name, email, email_verified, firebase } = req.user;

    if (firebase?.sign_in_provider !== "google.com") {
      return resp.status(401).json({
        status: false,
        message: "Invalid Google authentication",
      });
    }

    if (!email || !email_verified) {
      return resp.status(403).json({
        status: false,
        message: "Google email is not verified",
      });
    }

    const userEmail = email.trim().toLowerCase();
    let user = await User.findOne({ firebaseUid: uid });
    let isNewUser = false;

    // Register New Google User
    if (!user) {
      const existingUser = await User.findOne({ email: userEmail });

      if (existingUser) {
        return resp.status(409).json({
          status: false,
          message: "Please login and link your Google account",
        });
      }

      user = await User.create({
        name: name?.trim() || userEmail.split("@")[0],
        email: userEmail,
        firebaseUid: uid,
        authProvider: "google",
      });

      isNewUser = true;
    }

    if (!user.isActive) {
      return resp.status(403).json({
        status: false,
        message: "Your account is deactivated",
      });
    }

    const token = generateToken(user);

    return resp.status(isNewUser ? 201 : 200).json({
      status: true,
      message: isNewUser
        ? "Google registration successful"
        : "Google login successful",
      token: token,
      data: getUserData(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return resp.status(409).json({
        status: false,
        message: "Account already exists",
      });
    }

    return resp.status(500).json({
      status: false,
      message: "Unable to complete Google authentication",
    });
  }
}

// Link Google Account
async function handleLinkGoogle(req, resp) {
  try {
    const { firebaseToken, password } = req.body || {};

    if (
      typeof firebaseToken !== "string" ||
      typeof password !== "string" ||
      !firebaseToken.trim() ||
      !password.trim() ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return resp.status(400).json({
        status: false,
        message: "Google token and password are required",
      });
    }

    // Verify Firebase Token
    let googleUser;

    try {
      googleUser = await admin.auth().verifyIdToken(firebaseToken, true);
    } catch (error) {
      return resp.status(401).json({
        status: false,
        message: "Invalid or expired Google token",
      });
    }

    if (
      googleUser.firebase?.sign_in_provider !== "google.com" ||
      !googleUser.email ||
      !googleUser.email_verified ||
      !googleUser.auth_time ||
      Date.now() / 1000 - googleUser.auth_time > 300
    ) {
      return resp.status(403).json({
        status: false,
        message: "Please authenticate with Google again",
      });
    }

    const user = await User.findById(req.user.id).select("+password");

    if (!user || !user.isActive) {
      return resp.status(403).json({
        status: false,
        message: "Active user account is required",
      });
    }

    // Verify Existing Password
    if (!user.password || !(await bcrypt.compare(password, user.password))) {
      return resp.status(401).json({
        status: false,
        message: "Invalid password",
      });
    }

    if (user.email !== googleUser.email.trim().toLowerCase()) {
      return resp.status(403).json({
        status: false,
        message: "Google email must match your registered email",
      });
    }

    if (user.firebaseUid && user.firebaseUid !== googleUser.uid) {
      return resp.status(409).json({
        status: false,
        message: "Another Google account is already linked",
      });
    }

    // Link Google Account
    const result = await User.findOneAndUpdate(
      {
        _id: user._id,
        isActive: true,
        password: user.password,
        $or: [
          { firebaseUid: { $exists: false } },
          { firebaseUid: googleUser.uid },
        ],
      },
      {
        firebaseUid: googleUser.uid,
        authProvider: "both",
      },
      { new: true, runValidators: true },
    );

    if (!result) {
      return resp.status(409).json({
        status: false,
        message: "Account changed. Please try again",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Google account linked successfully",
      data: getUserData(result),
    });
  } catch (error) {
    if (error.code === 11000) {
      return resp.status(409).json({
        status: false,
        message: "Google account is already linked",
      });
    }

    return resp.status(500).json({
      status: false,
      message: "Unable to link Google account",
    });
  }
}

// Set Password for Google User
async function handleSetPassword(req, resp) {
  try {
    const { password, firebaseToken } = req.body || {};

    if (!isValidPassword(password)) {
      return resp.status(400).json({
        status: false,
        message: "Password must be at least 8 characters and maximum 72 bytes",
      });
    }

    if (typeof firebaseToken !== "string" || !firebaseToken.trim()) {
      return resp.status(400).json({
        status: false,
        message: "Google token is required",
      });
    }

    // Verify Firebase Token
    let googleUser;

    try {
      googleUser = await admin.auth().verifyIdToken(firebaseToken, true);
    } catch (error) {
      return resp.status(401).json({
        status: false,
        message: "Invalid or expired Google token",
      });
    }

    if (
      googleUser.firebase?.sign_in_provider !== "google.com" ||
      !googleUser.email_verified ||
      !googleUser.auth_time ||
      Date.now() / 1000 - googleUser.auth_time > 300
    ) {
      return resp.status(403).json({
        status: false,
        message: "Please authenticate with Google again",
      });
    }

    const user = await User.findById(req.user.id).select("+password");

    if (!user || !user.isActive) {
      return resp.status(403).json({
        status: false,
        message: "Active user account is required",
      });
    }

    if (user.firebaseUid !== googleUser.uid) {
      return resp.status(403).json({
        status: false,
        message: "Google account does not match",
      });
    }

    if (user.password) {
      return resp.status(409).json({
        status: false,
        message: "Password already exists",
      });
    }

    // Hash and Set Password
    const hashPassword = await bcrypt.hash(password, 12);

    const result = await User.findOneAndUpdate(
      {
        _id: user._id,
        isActive: true,
        firebaseUid: googleUser.uid,
        password: { $exists: false },
      },
      {
        password: hashPassword,
        authProvider: "both",
      },
      { new: true, runValidators: true },
    );

    if (!result) {
      return resp.status(409).json({
        status: false,
        message: "Account changed. Please try again",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Password set successfully",
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to set password",
    });
  }
}

// Change Password
async function handleChangePassword(req, resp) {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (
      typeof currentPassword !== "string" ||
      !currentPassword.trim() ||
      Buffer.byteLength(currentPassword, "utf8") > 72
    ) {
      return resp.status(400).json({
        status: false,
        message: "Valid current password is required",
      });
    }

    if (!isValidPassword(newPassword)) {
      return resp.status(400).json({
        status: false,
        message:
          "New password must be at least 8 characters and maximum 72 bytes",
      });
    }

    const user = await User.findById(req.user.id).select("+password");

    if (!user || !user.isActive) {
      return resp.status(403).json({
        status: false,
        message: "Active user account is required",
      });
    }

    if (!user.password) {
      return resp.status(400).json({
        status: false,
        message: "Please set your password first",
      });
    }

    const isPasswordMatch = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isPasswordMatch) {
      return resp.status(401).json({
        status: false,
        message: "Current password is incorrect",
      });
    }

    if (currentPassword === newPassword) {
      return resp.status(400).json({
        status: false,
        message: "New password must be different",
      });
    }

    // Hash and Update Password
    const hashPassword = await bcrypt.hash(newPassword, 12);

    const result = await User.findOneAndUpdate(
      {
        _id: user._id,
        isActive: true,
        password: user.password,
      },
      { password: hashPassword },
      { new: true, runValidators: true },
    );

    if (!result) {
      return resp.status(409).json({
        status: false,
        message: "Account changed. Please try again",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to change password",
    });
  }
}

// Get My Profile
async function handleMyProfile(req, resp) {
  try {
    const id = req.user.id;
    const result = await User.findById(id).select("name email isActive");

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    if (!result.isActive) {
      return resp.status(403).json({
        status: false,
        message: "Your account is deactivated",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "User found successfully",
      data: getUserData(result),
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to get user profile",
    });
  }
}

// Update User Profile
async function handleUserUpdate(req, resp) {
  try {
    const { id } = req.params;
    const { name } = req.body || {};

    if (id !== req.user.id) {
      return resp.status(403).json({
        status: false,
        message: "Access denied",
      });
    }

    if (typeof name !== "string" || !name.trim()) {
      return resp.status(400).json({
        status: false,
        message: "Name is required",
      });
    }

    const result = await User.findOneAndUpdate(
      { _id: id, isActive: true },
      { name: name.trim() },
      { new: true, runValidators: true },
    );

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "User updated successfully",
      data: getUserData(result),
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to update user",
    });
  }
}

// Deactivate User Account
async function handleUserDelete(req, resp) {
  try {
    const { id } = req.params;

    if (id !== req.user.id) {
      return resp.status(403).json({
        status: false,
        message: "Access denied",
      });
    }

    const result = await User.findOneAndUpdate(
      { _id: id, isActive: true },
      { isActive: false },
      { new: true },
    );

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Active user not found",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "User account deactivated successfully",
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to deactivate user account",
    });
  }
}

module.exports = {
  handleRegister,
  handleLogin,
  handleGoogleLogin,
  handleLinkGoogle,
  handleSetPassword,
  handleChangePassword,
  handleMyProfile,
  handleUserUpdate,
  handleUserDelete,
};