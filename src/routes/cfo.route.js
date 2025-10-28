import { Router } from "express";
import { checkUserType } from "../middlewares/checkUserType.js";

const cfoRouter = Router();

import {
  createCfo,
  loginCfo,
  getCfoDetails,
  getAllCfos,
  logoutCfo,
  changePassword,
  updateCfo,
  deleteCfo,
} from "../controllers/cfo.controller.js";

// Public routes
cfoRouter.post("/login", loginCfo);
cfoRouter.post("/logout", logoutCfo);

// Protected routes
cfoRouter.post("/", checkUserType(["ADMIN"]), createCfo);
cfoRouter.get("/:id", checkUserType(["ADMIN", "CFO"]), getCfoDetails);
cfoRouter.get("/", checkUserType(["ADMIN"]), getAllCfos);
cfoRouter.put("/:id", checkUserType(["ADMIN", "CFO"]), updateCfo);
cfoRouter.delete("/:id", checkUserType(["ADMIN"]), deleteCfo);
cfoRouter.post(
  "/:id/change-password",
  checkUserType(["ADMIN", "CFO"]),
  changePassword
);

export default cfoRouter;
