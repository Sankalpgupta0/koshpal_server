import { Router } from "express";
import { checkUserType } from "../middlewares/checkUserType.js";
import {
  createAdmin,
  loginAdmin,
  logoutAdmin,
  getAdminDetails,
} from "../controllers/admin.controller.js";

const adminRouter = Router();

// Public routes
adminRouter.post("/login", loginAdmin);
adminRouter.post("/", createAdmin);

// Protected routes
adminRouter.post("/logout", logoutAdmin);
adminRouter.get("/:id", checkUserType(["ADMIN"]), getAdminDetails);

export default adminRouter;
