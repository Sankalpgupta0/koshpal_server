import jwt from "jsonwebtoken";
import Admin from "../models/admin.model.js";
import CFO from "../models/cfo.model.js";
import Employee from "../models/employee.model.js";
import Hr from "../models/hr.model.js";

const checkUserType = (allowedTypes) => async (req, res, next) => {
  try {
    // Get token from Authorization header or cookies
    let token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      token = req.cookies?.token || req.cookies?.authToken;
    }

    if (!token) {
      return res
        .status(401)
        .json({ message: "No token provided. Authentication required." });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if(!decoded) {
      return res.status(401).json({ message: "Invalid token" });
    }

    const userType = decoded.userType;

    // TODO : send usertype in token
    // Check user in all collections


    console.log("userType is :", userType);
    // Check if user type is allowed
    if (!allowedTypes.includes(userType)) {
      return res.status(403).json({
        message: `Access denied. This route is only accessible to ${allowedTypes.join(", ")} users.`,
      });
    }

    let user = null; 
    if(userType === "ADMIN") {
      user = await Admin.findById(decoded.id);
    } else if(userType === "CFO") {
      user = await CFO.findById(decoded.id);
    } else if(userType === "HR") {
      user = await Hr.findById(decoded.id);
    } else if(userType === "EMPLOYEE") {
      user = await Employee.findById(decoded.id);
    }
    if(!user) {
      return res.status(401).json({ message: "Invalid token" });
    }

    // Attach user info to request
    req.user = user;
    req.userType = userType;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token format" });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token has expired" });
    }

    next(error);
  }
};

export { checkUserType };
