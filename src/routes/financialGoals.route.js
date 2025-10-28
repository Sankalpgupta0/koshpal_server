import { Router } from "express";
import { checkUserType } from "../middlewares/checkUserType.js";

const financialGoalsRouter = Router();

import {
  createFinancialGoals,
  getFinancialGoalsByEmployeeId,
  updateFinancialGoals,
  addGoal,
  updateGoal,
  deleteGoal,
  deleteFinancialGoals,
} from "../controllers/financialGoals.controller.js";

// Protected routes - employees can manage their own goals, HR/CFO/ADMIN can view/manage all
financialGoalsRouter.post(
  "/",
  checkUserType(["ADMIN", "HR", "EMPLOYEE"]),
  createFinancialGoals
);

financialGoalsRouter.get(
  "/:employeeId",
  checkUserType(["ADMIN", "HR", "CFO", "EMPLOYEE"]),
  getFinancialGoalsByEmployeeId
);

financialGoalsRouter.put(
  "/:employeeId",
  checkUserType(["ADMIN", "HR", "EMPLOYEE"]),
  updateFinancialGoals
);

financialGoalsRouter.post(
  "/:employeeId/goal",
  checkUserType(["ADMIN", "HR", "EMPLOYEE"]),
  addGoal
);

financialGoalsRouter.put(
  "/:employeeId/goal/:goalId",
  checkUserType(["ADMIN", "HR", "EMPLOYEE"]),
  updateGoal
);

financialGoalsRouter.delete(
  "/:employeeId/goal/:goalId",
  checkUserType(["ADMIN", "HR", "EMPLOYEE"]),
  deleteGoal
);

financialGoalsRouter.delete(
  "/:employeeId",
  checkUserType(["ADMIN", "HR", "EMPLOYEE"]),
  deleteFinancialGoals
);

export default financialGoalsRouter;
