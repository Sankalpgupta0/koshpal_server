import Transaction from "../models/transaction.model.js";
import SpendingSummary from "../models/spendingSummary.model.js";
import Employee from "../models/employee.model.js";

/** Helper to parse amount safely */
const parseAmount = (val) => {
  const num = Number(val);
  return Number.isFinite(num) ? num : 0;
};

/** Convert Map to plain object */
const mapToObj = (map) => (map instanceof Map ? Object.fromEntries(map) : map || {});

/** Get YYYY-MM key from date */
const getMonthKey = (d) => {
  const date = d instanceof Date ? d : new Date(d);
  if (isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 7);
};

/** Rebuild summary from all transactions */
export const rebuildSpendingSummaryFromTransactions = async (employeeId, transactions) => {
  const summaryData = {
    totalIncome: 0,
    totalSpending: 0,
    netSavings: 0,
    savingsRate: 0,
    categories: new Map(),
    monthlyData: [],
    totalTransactions: transactions.length,
    largestTransaction: { amount: 0, merchant: null, date: null, type: "DEBIT" },
  };

  const monthlyMap = {};

  for (const tx of transactions) {
    const month = getMonthKey(tx.transactionDate);
    if (!monthlyMap[month]) {
      monthlyMap[month] = {
        month,
        income: 0,
        spending: 0,
        transactionCount: 0,
        categories: new Map(),
      };
    }

    const amount = parseAmount(tx.amount);
    const type = (tx.txnType || "DEBIT").toUpperCase();
    const cat = tx.categoryId || tx.categoryName || "others";

    // Update totals
    if (type === "CREDIT") {
      summaryData.totalIncome += amount;
      monthlyMap[month].income += amount;
    } else {
      summaryData.totalSpending += amount;
      monthlyMap[month].spending += amount;

      // Category-wise
      const prev = monthlyMap[month].categories.get(cat) || 0;
      monthlyMap[month].categories.set(cat, prev + amount);

      const prevTotal = summaryData.categories.get(cat) || 0;
      summaryData.categories.set(cat, prevTotal + amount);
    }

    monthlyMap[month].transactionCount += 1;

    // Update largest transaction
    if (amount > (summaryData.largestTransaction.amount || 0)) {
      summaryData.largestTransaction = {
        amount,
        merchant: tx.merchant || null,
        date: tx.transactionDate,
        type,
      };
    }
  }

  // Compute monthly savings and cumulative savings
  const sortedMonths = Object.keys(monthlyMap).sort(); // ascending
  let runningSavings = 0;
  for (const month of sortedMonths) {
    const m = monthlyMap[month];
    runningSavings += m.income - m.spending;
    m.savings = runningSavings;
    m.categories = mapToObj(m.categories);
    summaryData.monthlyData.push(m);
  }

  // Derived metrics
  summaryData.netSavings = summaryData.totalIncome - summaryData.totalSpending;
  summaryData.savingsRate = summaryData.totalIncome
    ? ((summaryData.netSavings / summaryData.totalIncome) * 100).toFixed(2)
    : 0;
  summaryData.mostFrequentCategory = summaryData.categories.size
    ? Array.from(summaryData.categories.entries()).sort((a, b) => b[1] - a[1])[0][0]
    : null;

  summaryData.categories = mapToObj(summaryData.categories);
  summaryData.lastCalculated = new Date();

  // Save or update
  let summary = await SpendingSummary.findOne({ employeeId });
  if (summary) {
    Object.assign(summary, summaryData);
    await summary.save();
  } else {
    summary = await SpendingSummary.create({ employeeId, ...summaryData });
  }

  return summary;
};

/** Update summary incrementally for a single transaction */
export const updateSpendingSummary = async (employeeId, transaction) => {
  if (!employeeId || !transaction) throw new Error("employeeId and transaction required");

  const amount = parseAmount(transaction.amount);
  const type = (transaction.txnType || "DEBIT").toUpperCase();
  const txDate = transaction.transactionDate || new Date(transaction.timestampMs || Date.now());
  const monthKey = getMonthKey(txDate);

  // Ensure employee exists
  const employee = await Employee.findById(employeeId).lean();
  if (!employee) throw new Error("Employee not found");

  let summary = await SpendingSummary.findOne({ employeeId });
  if (!summary) {
    const allTx = await Transaction.find({ employeeId }).sort({ transactionDate: 1 }).lean();
    return await rebuildSpendingSummaryFromTransactions(employeeId, allTx);
  }

  // Ensure categories map
  summary.categories = summary.categories instanceof Map ? summary.categories : new Map(Object.entries(summary.categories || {}));

  // Update totals
  if (type === "CREDIT") summary.totalIncome += amount;
  else summary.totalSpending += amount;
  summary.totalTransactions = (summary.totalTransactions || 0) + 1;

  // Update category
  const cat = transaction.categoryId || transaction.categoryName || "others";
  if (type === "DEBIT") {
    summary.categories.set(cat, (summary.categories.get(cat) || 0) + amount);
  }

  // Update largest transaction
  if (!summary.largestTransaction || amount > (summary.largestTransaction.amount || 0)) {
    summary.largestTransaction = {
      amount,
      merchant: transaction.merchant || null,
      date: txDate,
      type,
    };
  }

  // Update or create month bucket
  let monthData = summary.monthlyData.find((m) => m.month === monthKey);
  if (!monthData) {
    monthData = { month: monthKey, income: 0, spending: 0, transactionCount: 0, categories: {} };
    summary.monthlyData.push(monthData);
  }

  monthData.income += type === "CREDIT" ? amount : 0;
  monthData.spending += type === "DEBIT" ? amount : 0;
  monthData.transactionCount += 1;
  if (type === "DEBIT") {
    monthData.categories[cat] = (monthData.categories[cat] || 0) + amount;
  }

  // Recompute cumulative savings
  summary.monthlyData.sort((a, b) => a.month.localeCompare(b.month));
  let runningSavings = 0;
  summary.monthlyData.forEach((m) => {
    runningSavings += m.income - m.spending;
    m.savings = runningSavings;
  });

  // Trim to last 12 months descending
  summary.monthlyData = summary.monthlyData.slice(-12).sort((a, b) => b.month.localeCompare(a.month));

  // Derived metrics
  const monthCount = summary.monthlyData.length || 1;
  summary.averageMonthlyIncome = summary.totalIncome / monthCount;
  summary.averageMonthlySpending = summary.totalSpending / monthCount;
  summary.netSavings = summary.totalIncome - summary.totalSpending;
  summary.savingsRate = summary.totalIncome ? (summary.netSavings / summary.totalIncome) * 100 : 0;
  summary.mostFrequentCategory = summary.categories.size
    ? Array.from(summary.categories.entries()).sort((a, b) => b[1] - a[1])[0][0]
    : null;

  summary.categories = mapToObj(summary.categories);
  summary.lastCalculated = new Date();

  await summary.save();
  return summary;
};

/**
 * Bulk add transactions for an employee
 * POST /api/transactions/bulk
 */
export const bulkAddTransactions = async (req, res) => {
  try {
    const { employeeId, transactions } = req.body;

    if (!employeeId || !Array.isArray(transactions)) {
      return res.status(400).json({
        success: false,
        message: "Employee ID and transactions array are required",
      });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(400).json({ success: false, message: "Employee not found" });
    }

    const toInsert = transactions.map((txnData) => {
      const transactionDate = txnData.timestamp_ms
        ? new Date(txnData.timestamp_ms)
        : txnData.transactionDate
        ? new Date(txnData.transactionDate)
        : new Date();
      const amount = parseAmount(txnData.amount);

      return {
        employeeId,
        transactionId: txnData.transaction_id,
        sender: txnData.sender,
        messageBody: txnData.message_body,
        amount,
        currency: txnData.currency || "INR",
        txnType: (txnData.txn_type || "DEBIT").toUpperCase(),
        timestampMs: txnData.timestamp_ms,
        transactionDate,
        accountLast4: txnData.account_last4,
        merchant: txnData.merchant,
        categoryId: txnData.category_id,
        categoryName: txnData.category_name,
        upiRef: txnData.upi_ref,
        bank: txnData.bank,
        isStarred: txnData.is_starred || false,
        includeInCashFlow: txnData.include_in_cash_flow !== false,
        source: txnData.source || "sms",
        appVersion: txnData.app_version,
        deviceId: txnData.device_id,
      };
    });

    let inserted = [];
    try {
      inserted = await Transaction.insertMany(toInsert, { ordered: false });
    } catch (err) {
      inserted = err.insertedDocs || [];
    }

    if (inserted.length) {
      await Employee.findByIdAndUpdate(employeeId, { $push: { transactions: { $each: inserted.map((d) => d._id) } } });
    }

    // Rebuild summary once
    const allTransactions = await Transaction.find({ employeeId }).sort({ transactionDate: 1 }).lean();
    const summary = await rebuildSpendingSummaryFromTransactions(employeeId, allTransactions);

    res.status(200).json({
      success: true,
      message: `Processed ${transactions.length} transactions (inserted: ${inserted.length})`,
      data: {
        insertedCount: inserted.length,
        insertedIds: inserted.map((t) => t._id),
        summary,
      },
    });
  } catch (error) {
    console.error("Error in bulkAddTransactions:", error);
    res.status(500).json({
      success: false,
      message: "Failed to process bulk transactions",
      error: error.message,
    });
  }
};


/**
 * Incrementally update summary given a single transaction.
 * This will:
 * - update summary totals (income/spending)
 * - update categories object
 * - update monthlyData (find/create month bucket and update income/spending/transactionCount)
 * - recompute cumulative monthly savings (only for months affected: all months >= current month)
 */

/**
 * Add a new transaction for an employee
 * POST /api/transactions
 */
export const addTransaction = async (req, res) => {
  try {
    const { employeeId, ...txnData } = req.body;

    if (!employeeId) {
      return res.status(400).json({
        success: false,
        message: "Employee ID is required",
      });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(400).json({
        success: false,
        message: "Employee not present in the database",
      });
    }

    // Prevent duplicate by transactionId if provided
    if (txnData.transaction_id) {
      const existing = await Transaction.findOne({ transactionId: txnData.transaction_id });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: "Transaction with this ID already exists",
          data: existing,
        });
      }
    }

    // Convert timestamp to Date safely
    let transactionDate = txnData.timestamp_ms ? new Date(txnData.timestamp_ms) : 
                          (txnData.transactionDate ? new Date(txnData.transactionDate) : new Date());
    
    if (Number.isNaN(transactionDate.getTime())) {
      transactionDate = new Date(); // fallback to now
    }

    // Map snake_case to camelCase and prepare transaction data
    const amount = parseAmount(txnData.amount);
    const transactionToCreate = {
      employeeId,
      transactionId: txnData.transaction_id,
      sender: txnData.sender,
      messageBody: txnData.message_body,
      amount,
      currency: txnData.currency || "INR",
      txnType: (txnData.txn_type || "DEBIT").toUpperCase(),
      timestampMs: txnData.timestamp_ms,
      transactionDate,
      accountLast4: txnData.account_last4,
      merchant: txnData.merchant,
      categoryId: txnData.category_id,
      categoryName: txnData.category_name,
      upiRef: txnData.upi_ref,
      bank: txnData.bank,
      isStarred: txnData.is_starred || false,
      includeInCashFlow: txnData.include_in_cash_flow !== false,
      source: txnData.source || "sms",
      appVersion: txnData.app_version,
      deviceId: txnData.device_id,
    };

    // Create transaction
    const transaction = await Transaction.create(transactionToCreate);

    // Push transaction id to employee in one op
    await Employee.findByIdAndUpdate(employeeId, {
      $push: { transactions: transaction._id },
    });

    // Update spending summary (single-transaction update)
    await updateSpendingSummary(employeeId, transaction);

    res.status(201).json({
      success: true,
      message: "Transaction created successfully",
      data: transaction,
    });
  } catch (error) {
    console.error("Error in addTransaction:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate key error (probably transaction ID already exists)",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create transaction",
      error: error.message,
    });
  }
};

/**
 * Get transactions for an employee
 * GET /api/transactions/:employeeId
 */
export const getTransactions = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { startDate, endDate, txnType, categoryId, limit = 50, skip = 0 } = req.query;

    if (!employeeId) {
      return res.status(400).json({ success: false, message: "employeeId is required" });
    }

    const query = { employeeId };

    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) query.transactionDate.$gte = new Date(startDate);
      if (endDate) query.transactionDate.$lte = new Date(endDate);
    }

    if (txnType) query.txnType = txnType;
    if (categoryId) query.categoryId = categoryId;

    const transactions = await Transaction.find(query)
      .sort({ transactionDate: -1 })
      .limit(Math.min(1000, parseInt(limit, 10) || 50))
      .skip(parseInt(skip, 10) || 0);

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    console.error("Error in getTransactions:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch transactions",
      error: error.message,
    });
  }
};

/**
 * Get spending summary for an employee
 * GET /api/transactions/:employeeId/summary
 */
export const getSpendingSummary = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return res.status(400).json({ success: false, message: "employeeId is required" });
    }

    const employee = await Employee.findById(employeeId).select("_id");
    if (!employee) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    let summary = await SpendingSummary.findOne({ employeeId });

    if (!summary) {
      const transactions = await Transaction.find({ employeeId }).sort({ transactionDate: 1 }).lean();
      summary = await rebuildSpendingSummaryFromTransactions(employeeId, transactions);
    } else {
      const lastCalculated = summary.lastCalculated || new Date(0);
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      if (lastCalculated < oneHourAgo) {
        const recentTransactions = await Transaction.find({
          employeeId,
          transactionDate: { $gt: lastCalculated },
        }).sort({ transactionDate: 1 }).lean();

        if (recentTransactions.length > 0) {
          for (const txn of recentTransactions) {
            await updateSpendingSummary(employeeId, txn);
          }
          summary = await SpendingSummary.findOne({ employeeId });
        }
      }
    }

    // ✅ Ensure safe defaults
    summary.totalIncome ??= 0;
    summary.totalSpending ??= 0;
    summary.monthlyData ??= [];

    // 🧮 Rebuild monthly breakdown from transactions
    const transactions = await Transaction.find({ employeeId }).lean();

    const monthlyMap = {};
    const overallCategories = new Map();
    
    for (const txn of transactions) {
      const month = txn.transactionDate.toISOString().slice(0, 7); // e.g. "2025-10"
      if (!monthlyMap[month]) {
        monthlyMap[month] = { month, income: 0, spending: 0, savings: 0, categories: new Map() };
      }

      const amount = txn.amount || 0;
      if (txn.txnType === "CREDIT") {
        monthlyMap[month].income += amount;
      } else if (txn.txnType === "DEBIT") {
        monthlyMap[month].spending += amount;
        
        // Track category-wise spending for this month
        const category = txn.categoryId || txn.categoryName || "others";
        const currentCategoryAmount = monthlyMap[month].categories.get(category) || 0;
        monthlyMap[month].categories.set(category, currentCategoryAmount + amount);
        
        // Track overall categories
        const overallCategoryAmount = overallCategories.get(category) || 0;
        overallCategories.set(category, overallCategoryAmount + amount);
      }
    }

    // 🧾 Calculate monthly savings (cumulative) and convert categories to objects
    let runningSavings = 0;
    const sortedMonths = Object.keys(monthlyMap).sort(); // ascending order
    for (const month of sortedMonths) {
      const data = monthlyMap[month];
      runningSavings += data.income - data.spending;
      data.savings = runningSavings;
      data.categories = mapToObj(data.categories); // Convert Map to plain object
    }

    // ✅ Update summary
    summary.monthlyData = sortedMonths.map((m) => monthlyMap[m]);
    summary.totalIncome = summary.monthlyData.reduce((sum, m) => sum + m.income, 0);
    summary.totalSpending = summary.monthlyData.reduce((sum, m) => sum + m.spending, 0);
    summary.netSavings = summary.totalIncome - summary.totalSpending;
    summary.savingsRate =
      summary.totalIncome > 0 ? ((summary.netSavings / summary.totalIncome) * 100).toFixed(2) : 0;
    summary.categories = mapToObj(overallCategories); // Add overall categories
    summary.lastCalculated = new Date();

    await summary.save();

    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error("Error in getSpendingSummary:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch spending summary",
      error: error.message,
    });
  }
};


/**
 * Recalculate spending summary for an employee
 * POST /api/transactions/:employeeId/recalculate
 *
 * This function now rebuilds the summary in-memory from all transactions and saves once.
 */
export const recalculateSummary = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return res.status(400).json({ success: false, message: "employeeId is required" });
    }

    // Get all transactions and rebuild summary in-memory (single save)
    const transactions = await Transaction.find({ employeeId }).sort({ transactionDate: 1 });

    const summary = await rebuildSpendingSummaryFromTransactions(employeeId, transactions);

    res.status(200).json({
      success: true,
      message: "Spending summary recalculated successfully",
      data: summary,
    });
  } catch (error) {
    console.error("Error in recalculateSummary:", error);
    res.status(500).json({
      success: false,
      message: "Failed to recalculate spending summary",
      error: error.message,
    });
  }
};
