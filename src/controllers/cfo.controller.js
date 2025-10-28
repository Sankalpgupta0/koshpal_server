import jwt from "jsonwebtoken";
import CFO from "../models/cfo.model.js";
import Session from "../models/sessions.model.js";

// Create a new CFO
const createCfo = async (req, res) => {
  const { email, password, fullName, description } = req.body;
  if (!email || !password) {
    return res.status(400).send("Email and password are required");
  }
  if (password.length < 8) {
    return res.status(400).send("Password must be at least 8 characters long");
  }
  if (!/.+\@.+\..+/.test(email)) {
    return res.status(400).send("Please fill a valid email address");
  }

  const existedCfo = await CFO.findOne({ email });
  if (existedCfo) {
    return res.status(400).send("Email already exists");
  }

  const newCfo = await CFO.create({
    email,
    password,
    fullName: fullName || "CFO Name",
    description:
      description ||
      "Experienced CFO with a demonstrated history of working in the financial services industry.",
  });

  return res.status(201).json({
    message: "CFO created successfully",
    cfo: newCfo,
  });
};

// CFO login
const loginCfo = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).send("Email and password are required");
  }

  const cfo = await CFO.findOne({ email });
  if (!cfo) {
    return res.status(400).send("Invalid email or password");
  }

  const isMatch = await cfo.isPasswordCorrect(password);
  if (!isMatch) {
    return res.status(400).send("Invalid email or password");
  }

  // Generate JWT token
  const token = jwt.sign(
    { id: cfo._id, userType: "CFO" },
    process.env.JWT_SECRET,
    {
      expiresIn: "30d",
    }
  );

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
    cfo: {
      id: cfo._id,
      email: cfo.email,
      fullName: cfo.fullName,
    },
    token,
  });
};

// Get CFO details by ID
const getCfoDetails = async (req, res) => {
  const { id } = req.params;
  const cfo = await CFO.findById(id).select("-password");
  if (!cfo) {
    return res.status(404).send("CFO not found");
  }
  return res.status(200).json(cfo);
};

// Get all CFOs
const getAllCfos = async (req, res) => {
  const cfos = await CFO.find().select("-password");
  return res.status(200).json(cfos);
};

// Logout CFO
const logoutCfo = (req, res) => {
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

    const cfo = await CFO.findById(id);
    if (!cfo) {
      return res.status(404).send("CFO not found");
    }

    const isMatch = await cfo.isPasswordCorrect(currentPassword);
    if (!isMatch) {
      return res.status(400).send("Current password is incorrect");
    }

    cfo.password = newPassword;
    await cfo.save();

    return res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).send("Internal server error");
  }
};

// Update CFO profile
const updateCfo = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (updates.email && !/.+\@.+\..+/.test(updates.email)) {
      return res.status(400).send("Please fill a valid email address");
    }

    if (updates.password && updates.password.length < 8) {
      return res.status(400).send("Password must be at least 8 characters long");
    }

    const cfo = await CFO.findByIdAndUpdate(id, updates, { new: true }).select("-password");
    if (!cfo) {
      return res.status(404).send("CFO not found");
    }

    return res.status(200).json({ message: "CFO updated successfully", cfo });
  } catch (error) {
    console.error(error);
    return res.status(500).send("Internal server error");
  }
};

// Delete CFO
const deleteCfo = async (req, res) => {
  try {
    const { id } = req.params;
    const cfo = await CFO.findByIdAndDelete(id);
    if (!cfo) {
      return res.status(404).send("CFO not found");
    }
    return res.status(200).json({ message: "CFO deleted successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).send("Internal server error");
  }
};

const updateSlots = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, slots } = req.body;

    const cfo = await CFO.findById(id);
    if (!cfo) {
      return res.status(404).json({ message: "CFO not found" });
    }

    cfo.available_slots[date] = slots;
    await cfo.save();
    return res.status(200).json({ message: "Slots updated", cfo });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateDefaultSlot = async (req, res) => {
  try {
    const { id } = req.params;
    const { slots } = req.body;

    const cfo = await CFO.findById(id);
    if (!cfo) {
      return res.status(404).json({ message: "CFO not found" });
    }

    cfo.available_slots.default = slots;
    await cfo.save();
    return res.status(200).json({ message: "Default slots updated", cfo });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const fetchPreviousSessions = async (req, res) => {
  try {
    const { id } = req.params;
    //current date
    const date = new Date();

    const sessions = await Session.find({ cfo: id }).populate("employee");
    //take sessions where date is less than or equal to date
    const previousSessions = sessions.filter((session) => session.date <= date);
    return res.status(200).json(previousSessions);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const fetchUpcomingSessions = async (req, res) => {
  try {
    const { id } = req.params;
    const date = new Date();
    const sessions = await Session.find({ cfo: id }).populate("employee");
    const upcomingSessions = sessions.filter((session) => session.date > date);
    return res.status(200).json(upcomingSessions);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const fetchAvgRating = async (req, res) => {
  try {
    const { id } = req.params;
    const cfo = await CFO.findById(id);
    if (!cfo) {
      return res.status(404).json({ message: "CFO not found" });
    }
    const avgRating =
      cfo.reviews.reduce((acc, review) => acc + review.rating, 0) /
      cfo.reviews.length;
    return res.status(200).json({ avgRating });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};



export {
  createCfo,
  loginCfo,
  getCfoDetails,
  getAllCfos,
  logoutCfo,
  changePassword,
  updateCfo,
  deleteCfo,
  updateSlots,
  updateDefaultSlot,
  fetchPreviousSessions,
  fetchUpcomingSessions,
  fetchAvgRating,
};
