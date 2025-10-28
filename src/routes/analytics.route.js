import { Router } from "express";
import {
  getCompanyAnalytics,
  getEmployeeInsights,
  getSpendingTrends,
  compareWithAverage,
  getCfoSessionAnalytics,
} from "../controllers/analytics.controller.js";
import { checkUserType } from "../middlewares/checkUserType.js";

const analyticsRouter = Router();

// Company analytics (HR/Admin only)
analyticsRouter.get(
  "/company/:companyId",
  checkUserType(["HR", "ADMIN"]),
  getCompanyAnalytics
);

// Employee insights (Employee can view own, HR/CFO/Admin can view any)
analyticsRouter.get("/employee/:employeeId", getEmployeeInsights);

// Spending trends
analyticsRouter.get("/trends/:employeeId", getSpendingTrends);

// Compare with company average
analyticsRouter.get("/compare/:employeeId", compareWithAverage);

// CFO session analytics
analyticsRouter.get(
  "/sessions/cfo/:cfoId",
  checkUserType(["CFO", "ADMIN"]),
  getCfoSessionAnalytics
);

export default analyticsRouter;
