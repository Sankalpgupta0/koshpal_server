import Employee from "../models/employee.model.js";
import { addEmployeeToCompany } from "./company.controller.js";

// Create new Employee
const createEmployee = async (req, res) => {
  try {
    const {
      companyId,
      name,
      email,
      phone,
      password,
      salary,
      budget,
      department,
      dateJoined,
    } = req.body;

    // ✅ Basic validations
    if (!email || !password || !companyId) {
      return res
        .status(400)
        .json({ error: "companyId, email, and password are required" });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: "Password must be at least 8 characters long" });
    }

    if (!/.+\@.+\..+/.test(email)) {
      return res.status(400).json({ error: "Please provide a valid email address" });
    }

    // ✅ Check if employee already exists
    const existedEmployee = await Employee.findOne({ email });
    if (existedEmployee) {
      return res.status(400).json({ error: "Email already exists" });
    }

    // ✅ Create employee (pre-save hook handles password hashing)
    const newEmployee = new Employee({
      companyId,
      name: name?.trim() || "",
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || "",
      password,
      salary: salary ?? 0,
      budget: budget ?? 0,
      department: department?.trim() || "",
      dateJoined: dateJoined ? new Date(dateJoined) : new Date(),
    });

    await newEmployee.save(); // ensures pre-save hook (bcrypt) runs

    // ✅ Link employee to company record
    try {
      await addEmployeeToCompany(companyId, newEmployee._id);
    } catch (err) {
      console.error("Failed to add employee to company:", err);
      await Employee.findByIdAndDelete(newEmployee._id);
      return res.status(500).json({
        error: "Failed to link employee to company. Please try again.",
      });
    }

    // ✅ Return success response
    return res.status(201).json({
      message: "Employee created successfully",
      employee: {
        _id: newEmployee._id,
        name: newEmployee.name,
        email: newEmployee.email,
        phone: newEmployee.phone,
        companyId: newEmployee.companyId,
        department: newEmployee.department,
        salary: newEmployee.salary,
        budget: newEmployee.budget,
        dateJoined: newEmployee.dateJoined,
        createdAt: newEmployee.createdAt,
      },
    });
  } catch (error) {
    console.error("Error creating employee:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Employee login
const loginEmployee = async (req, res) => {
  console.log("api called");
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).send("Email and password are required");
  }

  const employee = await Employee.findOne({ email });
  if (!employee) {
    return res.status(400).send("Invalid email or password");
  }

  const isMatch = await employee.isPasswordCorrect(password);
  if (!isMatch) {
    return res.status(400).send("Invalid email or password");
  }

  // Generate JWT token
  const jwt = await import("jsonwebtoken");
  const token = jwt.default.sign(
    { id: employee._id, userType: "EMPLOYEE" },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  // Set cookie
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  // Remove password from response
  const { password: _, ...employeeData } = employee.toObject();

  return res.status(200).json({
    message: "Login successful",
    employee: employeeData,
    token,
  });
};


// Update Employee details
const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Basic validations
    if (updates.email && !/.+\@.+\..+/.test(updates.email)) {
      return res.status(400).send("Please fill a valid email address");
    }

    if (updates.password && updates.password.length < 8) {
      return res
        .status(400)
        .send("Password must be at least 8 characters long");
    }

    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).send("Employee not found");
    }

    // --- Direct field updates ---
    const directFields = [
      "name",
      "email",
      "phone",
      "password",
      "salary",
      "department",
    ];
    directFields.forEach((field) => {
      if (typeof updates[field] !== "undefined") {
        employee[field] = updates[field];
      }
    });

    // --- Nested spendSummary updates ---
    if (updates.spendSummary) {
      employee.spendSummary = {
        ...(employee.spendSummary?._doc || employee.spendSummary || {}),
        ...updates.spendSummary,
        categories: {
          ...(employee.spendSummary?.categories || {}),
          ...(updates.spendSummary.categories || {}),
        },
      };
    }

    await employee.save();

    return res.status(200).json({
      message: "Employee updated successfully",
      employee: {
        ...employee.toObject(),
        password: undefined, // never return hashed password
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).send("Internal server error");
  }
};

// Delete Employee
const deleteEmployee = async (req, res) => {
  const { id } = req.params;
  const employee = await Employee.findByIdAndDelete(id);
  if (!employee) {
    return res.status(404).send("Employee not found");
  }
  return res.status(200).json({ message: "Employee deleted successfully" });
};

// === used by HR of that company ===

// get all employees with pagination
const getEmployees = async (req, res) => {
  const pageNum = Number(req.query.page || 1);
  const limitNum = Number(req.query.limit || 10);
  const skip = (pageNum - 1) * limitNum;

  // filter by companyId
  const { companyId } = req.body;
  if (!companyId) {
    return res.status(400).send("companyId is required");
  }

  const employees = await Employee.find({ companyId })
    .skip(skip)
    .limit(limitNum);
  return res.status(200).json(employees);
};

// Get Employee details by ID
const getEmployeeById = async (req, res) => {
  const { id } = req.params;
  const employee = await Employee.findById(id).populate("bookedSessions");
  if (!employee) {
    return res.status(404).send("Employee not found");
  }
  return res.status(200).json(employee);
};

export {
  createEmployee,
  getEmployees,
  loginEmployee,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};