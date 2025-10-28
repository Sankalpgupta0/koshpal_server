import { Router } from "express";
import {
	bookSession
} from "../controllers/meet.controller.js";
import { checkUserType } from "../middlewares/checkUserType.js";

const meetRouter = Router();

meetRouter.post("/", checkUserType(["ADMIN", "HR", "EMPLOYEE"]), bookSession);


export default meetRouter;
