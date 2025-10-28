import { Router } from "express";
import {
  addTransaction,
  getTransactions,
  getSpendingSummary,
  recalculateSummary,
  bulkAddTransactions,
} from "../controllers/transaction.controller.js";

const transactionRouter = Router();

// Add a single transaction
transactionRouter.post("/", addTransaction);

// Bulk add transactions
transactionRouter.post("/bulk", bulkAddTransactions);

// Get transactions for an employee
transactionRouter.get("/:employeeId", getTransactions);

// Get spending summary for an employee
transactionRouter.get("/:employeeId/summary", getSpendingSummary);

// Recalculate spending summary
transactionRouter.post("/:employeeId/recalculate", recalculateSummary);

export default transactionRouter;
