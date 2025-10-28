import { Router } from "express";
import { checkUserType } from "../middlewares/checkUserType.js";

const hrRouter = Router();

import {
  createHr,
  loginHr,
  updateHr,
  deleteHr,
  getAllHrs,
  getHrDetails,
  logoutHr,
  changePassword,
} from "../controllers/hr.controller.js";

// Public routes
hrRouter.post("/login", loginHr);
hrRouter.post("/logout", logoutHr);

// Protected routes
hrRouter.post("/", checkUserType(["ADMIN"]), createHr);
hrRouter.put("/:id", checkUserType(["ADMIN", "HR"]), updateHr);
hrRouter.delete("/:id", checkUserType(["ADMIN"]), deleteHr);
hrRouter.get("/", checkUserType(["ADMIN"]), getAllHrs);
hrRouter.get("/:id", checkUserType(["ADMIN", "HR"]), getHrDetails);
hrRouter.post(
  "/:id/change-password",
  checkUserType(["ADMIN", "HR"]),
  changePassword
);

export default hrRouter;
