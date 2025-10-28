import Company from "../models/company.model.js";

// Create new Company
const createCompany = async (req, res) => {
  try {
    const { name, email, phone, address, website } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required"
      });
    }
    
    if (!/.+\@.+\..+/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please fill a valid email address"
      });
    }

    const existedCompany = await Company.findOne({ email });
    if (existedCompany) {
      return res.status(400).json({
        success: false,
        message: "Email already exists"
      });
    }

    const newCompany = await Company.create({
      name,
      email,
      phone: phone || "",
      address: address || "",
      website: website || "",
    });

    return res.status(201).json({
      success: true,
      message: "Company created successfully",
      company: newCompany,
    });
  } catch (error) {
    console.error("Error creating company:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create company",
      error: error.message
    });
  }
};

// Get Company details by ID
const getCompanyDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const company = await Company.findById(id)
      .populate("employees", "-password")
      .populate("hrs", "-password");
      
    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found"
      });
    }
    
    return res.status(200).json({
      success: true,
      data: company,
    });
  } catch (error) {
    console.error("Error getting company:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch company",
      error: error.message
    });
  }
};

const updateCompanyDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, website } = req.body;

    if (email && !/.+\@.+\..+/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please fill a valid email address"
      });
    }

    const company = await Company.findByIdAndUpdate(
      id,
      { name, email, phone, address, website },
      { new: true, runValidators: true },
    );

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Company updated successfully",
      company,
    });
  } catch (error) {
    console.error("Error updating company:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update company",
      error: error.message
    });
  }
};

// Delete Company
const deleteCompany = async (req, res) => {
  try {
    const { id } = req.params;
    const company = await Company.findByIdAndDelete(id);
    
    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found"
      });
    }
    
    return res.status(200).json({
      success: true,
      message: "Company deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting company:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete company",
      error: error.message
    });
  }
};

// function to add an employee to a company
const addEmployeeToCompany = async (companyId, employeeId) => {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new Error("Company not found");
  }
  company.employees.push(employeeId);
  await company.save();
};

const addHrToCompany = async (companyId, hrId) => {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new Error("Company not found");
  }
  company.hrs.push(hrId);
  await company.save();
};

export {
  createCompany,
  getCompanyDetails,
  addEmployeeToCompany,
  updateCompanyDetails,
  deleteCompany,
  addHrToCompany,
};
