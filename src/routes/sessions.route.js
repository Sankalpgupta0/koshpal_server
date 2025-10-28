import { Router } from "express";
import {
  createSession,
  getSessionById,
  getSessions,
  updateSession,
  deleteSession,
} from "../controllers/sessions.controller.js";

const sessionsRouter = Router();

sessionsRouter.post("/", createSession);
sessionsRouter.get("/", getSessions);
sessionsRouter.get("/:id", getSessionById);
sessionsRouter.put("/:id", updateSession);
sessionsRouter.delete("/:id", deleteSession);

export default sessionsRouter;
