import { Router } from "express";
import { checkUserType } from "../middlewares/checkUserType.js";

const employeeRouter = Router();

import {
  createEmployee,
  loginEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  // logoutEmployee,
  // changePassword,
} from "../controllers/employee.controller.js";

// Public routes
employeeRouter.post("/login", loginEmployee);
// employeeRouter.post("/logout", logoutEmployee);

// Protected routes
employeeRouter.post("/", checkUserType(["ADMIN", "HR"]), createEmployee);
employeeRouter.get("/", checkUserType(["ADMIN", "HR", "CFO"]), getEmployees);
employeeRouter.get(
  "/:id",
  checkUserType(["ADMIN", "HR", "CFO", "EMPLOYEE"]),
  getEmployeeById,
);
employeeRouter.put(
  "/:id",
  checkUserType(["ADMIN", "HR", "EMPLOYEE"]),
  updateEmployee,
);
employeeRouter.delete("/" + ":id", checkUserType(["ADMIN", "HR"]), deleteEmployee);
// employeeRouter.post(
//   "/:id/change-password",
//   checkUserType(["ADMIN", "HR", "EMPLOYEE"]),
//   changePassword
// );

export default employeeRouter;
