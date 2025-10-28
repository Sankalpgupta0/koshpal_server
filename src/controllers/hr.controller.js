import jwt from "jsonwebtoken";
import Hr from "../models/hr.model.js";
import { addHrToCompany } from "./company.controller.js";

// Create new HR
const createHr = async (req, res) => {
  try {
    const { email, password, companyId } = req.body;

    if (!email || !password) {
      return res.status(400).send("Email and password are required");
    }
    if (password.length < 8) {
      return res
        .status(400)
        .send("Password must be at least 8 characters long");
    }
    if (!/.+\@.+\..+/.test(email)) {
      return res.status(400).send("Please fill a valid email address");
    }
    if (!companyId) {
      return res.status(400).send("Company name is required");
    }

    const existedHr = await Hr.findOne({ email });
    if (existedHr) {
      return res.status(400).send("Email already exists");
    }

    const newHr = await Hr.create({
      email,
      password,
      companyId,
    });

    await addHrToCompany(companyId, newHr._id).catch(async (err) => {
      console.error("Failed to add HR to company:", err);
      await Hr.findByIdAndDelete(newHr._id);
      return res
        .status(500)
        .send("Failed to add HR to company record... please try again");
    });

    return res.status(201).json({
      message: "HR created successfully",
      hr: newHr,
    });
  } catch (err) {
    console.error("Error creating HR:", err);
    return res.status(500).send("Server error while creating HR");
  }
};

// HR login
const loginHr = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).send("Email and password are required");
  }

  const hr = await Hr.findOne({ email });
  if (!hr) {
    return res.status(400).send("Invalid email or password");
  }

  const isMatch = await hr.isPasswordCorrect(password);
  if (!isMatch) {
    return res.status(400).send("Invalid email or password");
  }

  // Generate JWT token
  const token = jwt.sign({ id: hr._id, userType: "HR" }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });

  // Set cookie options
  const cookieOptions = {
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  };

  // Set the token as a cookie
  res.cookie("token", token, cookieOptions);

  return res.status(200).json({
    message: "Login successful",
    hr: {
      id: hr._id,
      email: hr.email,
      companyName: hr.companyName,
    },
    token,
  });
};

// Update HR details
const updateHr = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  if (updates.password && updates.password.length < 8) {
    return res.status(400).send("Password must be at least 8 characters long");
  }

  if (updates.email && !/.+\@.+\..+/.test(updates.email)) {
    return res.status(400).send("Please fill a valid email address");
  }

  const hr = await Hr.findByIdAndUpdate(id, updates, { new: true }).select(
    "-password",
  );
  if (!hr) {
    return res.status(404).send("HR not found");
  }
  return res.status(200).json({
    message: "HR updated successfully",
    hr,
  });
};

// Delete HR
const deleteHr = async (req, res) => {
  const { id } = req.params;
  const hr = await Hr.findByIdAndDelete(id);
  if (!hr) {
    return res.status(404).send("HR not found");
  }
  return res.status(200).json({
    message: "HR deleted successfully",
  });
};

// === for admin use only ===
// get all hr's with filter according to companyId
const getAllHrs = async (req, res) => {
  const { companyId } = req.query;
  const filter = {};
  if (companyId) {
    filter.companyId = companyId;
  }
  const hrs = await Hr.find(filter).select("-password");
  return res.status(200).json(hrs);
};
// Get HR details by ID
const getHrDetails = async (req, res) => {
  const { id } = req.params;
  const hr = await Hr.findById(id).select("-password");
  if (!hr) {
    return res.status(404).send("HR not found");
  }
  return res.status(200).json(hr);
};

// Logout HR
const logoutHr = (req, res) => {
  res.cookie("token", null, {
    expires: new Date(Date.now()),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  return res.status(200).json({ message: "Logged out successfully" });
};

// Change Password
const changePassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).send("Current password and new password are required");
    }

    if (newPassword.length < 8) {
      return res.status(400).send("New password must be at least 8 characters long");
    }

    const hr = await Hr.findById(id);
    if (!hr) {
      return res.status(404).send("HR not found");
    }

    const isMatch = await hr.isPasswordCorrect(currentPassword);
    if (!isMatch) {
      return res.status(400).send("Current password is incorrect");
    }

    hr.password = newPassword;
    await hr.save();

    return res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).send("Internal server error");
  }
};

export { createHr, loginHr, getHrDetails, updateHr, deleteHr, getAllHrs, logoutHr, changePassword };
