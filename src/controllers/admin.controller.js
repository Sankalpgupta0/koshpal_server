import jwt from "jsonwebtoken";
import Admin from "../models/admin.model.js";

// Create new Admin
const createAdmin = async (req, res) => {
  const { email, password, fullName } = req.body;
  if (!email || !password) {
    return res.status(400).send("Email and password are required");
  }
  if (password.length < 8) {
    return res.status(400).send("Password must be at least 8 characters long");
  }
  if (!/.+\@.+\..+/.test(email)) {
    return res.status(400).send("Please fill a valid email address");
  }

  const existedAdmin = await Admin.findOne({ email });
  if (existedAdmin) {
    return res.status(400).send("Email already exists");
  }

  const newAdmin = await Admin.create({
    email,
    password,
    fullName,
  });

  return res.status(201).json({
    message: "Admin created successfully",
    admin: newAdmin,
  });
};

// Admin login
const loginAdmin = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).send("Email and password are required");
  }

  // req.logStep("loginAdmin: Finding admin", { email });
  const admin = await Admin.findOne({ email });
  if (!admin) {
    return res.status(400).send("Invalid email or password");
  }

  const isMatch = await admin.isPasswordCorrect(password);
  if (!isMatch) {
    return res.status(400).send("Invalid email or password");
  }

  // Generate JWT token
  const token = jwt.sign({ id: admin._id, userType: "ADMIN" }, process.env.JWT_SECRET, {
    expiresIn: "30d", // Token expires in 30 days
  });

  // Set cookie options
  const cookieOptions = {
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    httpOnly: true, // Cannot be accessed by client-side scripts
    secure: process.env.NODE_ENV === "production", // Only sends over HTTPS in production
    sameSite: "strict",
  };

  // Set the token as a cookie
  res.cookie("token", token, cookieOptions);

  // Send response
  return res.status(200).json({
    message: "Login successful",
    admin: {
      id: admin._id,
      email: admin.email,
      fullName: admin.fullName,
    },
    token, // Also sending token in response for client-side storage if needed
  });
};

// Get Admin details by ID
const getAdminDetails = async (req, res) => {
  const { id } = req.params;
  const admin = await Admin.findById(id).select("-password");
  if (!admin) {
    return res.status(404).send("Admin not found");
  }
  return res.status(200).json(admin);
};

const logoutAdmin = (req, res) => {
  res.cookie("token", null, {
    expires: new Date(Date.now()),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  return res.status(200).json({ message: "Logged out successfully" });
};

export { createAdmin, loginAdmin, getAdminDetails, logoutAdmin };
