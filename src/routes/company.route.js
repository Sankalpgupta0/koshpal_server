import { Router } from "express";
import { checkUserType } from "../middlewares/checkUserType.js";

const companyRouter = Router();
import {
  createCompany,
  getCompanyDetails,
  updateCompanyDetails,
  deleteCompany,
} from "../controllers/company.controller.js";

// Protected routes
companyRouter.post("/", checkUserType(["ADMIN"]), createCompany);
companyRouter.get(
  "/:id",
  checkUserType(["ADMIN", "CFO", "HR"]),
  getCompanyDetails,
);
companyRouter.put("/:id", checkUserType(["ADMIN"]), updateCompanyDetails);
companyRouter.delete("/:id", checkUserType(["ADMIN"]), deleteCompany);

export default companyRouter;
