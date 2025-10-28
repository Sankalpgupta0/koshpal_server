import Employee from "../models/employee.model.js";
import Transaction from "../models/transaction.model.js";
import SpendingSummary from "../models/spendingSummary.model.js";
import Session from "../models/sessions.model.js";

/**
 * Get company-wide financial analytics
 * GET /api/analytics/company/:companyId
 */
export const getCompanyAnalytics = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { startDate, endDate } = req.query;

    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company ID is required" });
    }

    // Get all employees for this company
    const employees = await Employee.find({ companyId }).select("_id");
    const employeeIds = employees.map((e) => e._id);

    // Build date filter
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.transactionDate = {};
      if (startDate) dateFilter.transactionDate.$gte = new Date(startDate);
      if (endDate) dateFilter.transactionDate.$lte = new Date(endDate);
    }

    // Get all transactions for company employees
    const transactions = await Transaction.find({
      employeeId: { $in: employeeIds },
      ...dateFilter,
    });

    // Calculate aggregates
    let totalIncome = 0;
    let totalSpending = 0;
    const categoryTotals = new Map();
    const employeeSpending = new Map();

    for (const txn of transactions) {
      const amount = txn.amount || 0;
      
      if (txn.txnType === "CREDIT") {
        totalIncome += amount;
      } else {
        totalSpending += amount;
      }

      // Category totals
      const category = txn.categoryId || "others";
      categoryTotals.set(category, (categoryTotals.get(category) || 0) + amount);

      // Per employee spending
      const empId = txn.employeeId.toString();
      if (!employeeSpending.has(empId)) {
        employeeSpending.set(empId, { income: 0, spending: 0, transactions: 0 });
      }
      const empData = employeeSpending.get(empId);
      if (txn.txnType === "CREDIT") {
        empData.income += amount;
      } else {
        empData.spending += amount;
      }
      empData.transactions += 1;
    }

    // Calculate averages
    const employeeCount = employees.length || 1;
    const avgIncomePerEmployee = totalIncome / employeeCount;
    const avgSpendingPerEmployee = totalSpending / employeeCount;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalSpending) / totalIncome) * 100 : 0;

    // Top spending categories
    const topCategories = Array.from(categoryTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([category, amount]) => ({ category, amount }));

    // Employees with highest spending
    const topSpenders = Array.from(employeeSpending.entries())
      .sort((a, b) => b[1].spending - a[1].spending)
      .slice(0, 10)
      .map(([employeeId, data]) => ({
        employeeId,
        ...data,
        savingsRate: data.income > 0 ? ((data.income - data.spending) / data.income) * 100 : 0,
      }));

    return res.status(200).json({
      success: true,
      data: {
        companyId,
        employeeCount,
        totalIncome,
        totalSpending,
        netSavings: totalIncome - totalSpending,
        savingsRate: parseFloat(savingsRate.toFixed(2)),
        avgIncomePerEmployee: parseFloat(avgIncomePerEmployee.toFixed(2)),
        avgSpendingPerEmployee: parseFloat(avgSpendingPerEmployee.toFixed(2)),
        totalTransactions: transactions.length,
        topCategories,
        topSpenders,
        dateRange: {
          startDate: startDate || "all time",
          endDate: endDate || "present",
        },
      },
    });
  } catch (error) {
    console.error("❌ Error in getCompanyAnalytics:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch company analytics",
      error: error.message,
    });
  }
};

/**
 * Get employee financial insights
 * GET /api/analytics/employee/:employeeId
 */
export const getEmployeeInsights = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return res.status(400).json({ success: false, message: "Employee ID is required" });
    }

    // Get employee
    const employee = await Employee.findById(employeeId).select("name email salary department");
    if (!employee) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    // Get spending summary
    let summary = await SpendingSummary.findOne({ employeeId }).lean();
    if (summary && summary.categories instanceof Map) {
      summary.categories = Object.fromEntries(summary.categories);
    }

    // Get recent transactions
    const recentTransactions = await Transaction.find({ employeeId })
      .sort({ transactionDate: -1 })
      .limit(10)
      .lean();

    // Calculate insights
    const insights = {
      financialHealth: "Good",
      recommendations: [],
    };

    if (summary) {
      // Financial health score
      if (summary.savingsRate > 30) {
        insights.financialHealth = "Excellent";
      } else if (summary.savingsRate > 15) {
        insights.financialHealth = "Good";
      } else if (summary.savingsRate > 0) {
        insights.financialHealth = "Fair";
      } else {
        insights.financialHealth = "Needs Attention";
      }

      // Recommendations
      if (summary.savingsRate < 20) {
        insights.recommendations.push("Consider increasing your savings rate to at least 20%");
      }

      // Category-specific recommendations
      const categories = summary.categories || {};
      const totalSpending = summary.totalSpending || 1;

      Object.entries(categories).forEach(([category, amount]) => {
        const percentage = (amount / totalSpending) * 100;
        
        if (category === "food" && percentage > 30) {
          insights.recommendations.push(`Food expenses are ${percentage.toFixed(1)}% of spending. Consider meal planning to reduce costs.`);
        }
        if (category === "shopping" && percentage > 20) {
          insights.recommendations.push(`Shopping expenses are ${percentage.toFixed(1)}% of spending. Review discretionary purchases.`);
        }
        if (category === "emi" && percentage > 40) {
          insights.recommendations.push(`EMI payments are ${percentage.toFixed(1)}% of spending. Consider debt consolidation.`);
        }
      });

      // Spending trend
      if (summary.monthlyData && summary.monthlyData.length >= 2) {
        const latestMonth = summary.monthlyData[0];
        const previousMonth = summary.monthlyData[1];
        
        if (latestMonth && previousMonth) {
          const spendingIncrease = ((latestMonth.spending - previousMonth.spending) / previousMonth.spending) * 100;
          
          if (spendingIncrease > 20) {
            insights.recommendations.push(`Your spending increased by ${spendingIncrease.toFixed(1)}% this month. Review recent expenses.`);
          }
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        employee: {
          id: employee._id,
          name: employee.name,
          email: employee.email,
          salary: employee.salary,
          department: employee.department,
        },
        summary: summary || null,
        recentTransactions,
        insights,
      },
    });
  } catch (error) {
    console.error("❌ Error in getEmployeeInsights:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch employee insights",
      error: error.message,
    });
  }
};

/**
 * Get spending trends over time
 * GET /api/analytics/trends/:employeeId
 */
export const getSpendingTrends = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { months = 6 } = req.query;

    if (!employeeId) {
      return res.status(400).json({ success: false, message: "Employee ID is required" });
    }

    const summary = await SpendingSummary.findOne({ employeeId }).lean();
    
    if (!summary) {
      return res.status(404).json({ success: false, message: "No spending data found" });
    }

    // Get monthly data
    const monthlyData = (summary.monthlyData || [])
      .sort((a, b) => b.month.localeCompare(a.month))
      .slice(0, parseInt(months));

    // Calculate trends
    const trends = {
      months: monthlyData.map((m) => m.month),
      income: monthlyData.map((m) => m.income),
      spending: monthlyData.map((m) => m.spending),
      savings: monthlyData.map((m) => m.savings),
      savingsRate: monthlyData.map((m) => 
        m.income > 0 ? ((m.income - m.spending) / m.income) * 100 : 0
      ),
    };

    // Calculate growth rates
    if (monthlyData.length >= 2) {
      const latest = monthlyData[0];
      const oldest = monthlyData[monthlyData.length - 1];
      
      trends.growthRates = {
        income: oldest.income > 0 ? ((latest.income - oldest.income) / oldest.income) * 100 : 0,
        spending: oldest.spending > 0 ? ((latest.spending - oldest.spending) / oldest.spending) * 100 : 0,
      };
    }

    return res.status(200).json({
      success: true,
      data: trends,
    });
  } catch (error) {
    console.error("❌ Error in getSpendingTrends:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch spending trends",
      error: error.message,
    });
  }
};

/**
 * Compare employee with company average
 * GET /api/analytics/compare/:employeeId
 */
export const compareWithAverage = async (req, res) => {
  try {
    const { employeeId } = req.params;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    // Get employee summary
    const employeeSummary = await SpendingSummary.findOne({ employeeId }).lean();
    
    // Get all employees in same company
    const companyEmployees = await Employee.find({ companyId: employee.companyId }).select("_id");
    const employeeIds = companyEmployees.map((e) => e._id);

    // Get all summaries for company
    const companySummaries = await SpendingSummary.find({
      employeeId: { $in: employeeIds },
    }).lean();

    // Calculate company averages
    const avgIncome = companySummaries.reduce((sum, s) => sum + (s.totalIncome || 0), 0) / (companySummaries.length || 1);
    const avgSpending = companySummaries.reduce((sum, s) => sum + (s.totalSpending || 0), 0) / (companySummaries.length || 1);
    const avgSavingsRate = companySummaries.reduce((sum, s) => sum + (s.savingsRate || 0), 0) / (companySummaries.length || 1);

    const comparison = {
      employee: {
        income: employeeSummary?.totalIncome || 0,
        spending: employeeSummary?.totalSpending || 0,
        savingsRate: employeeSummary?.savingsRate || 0,
      },
      companyAverage: {
        income: parseFloat(avgIncome.toFixed(2)),
        spending: parseFloat(avgSpending.toFixed(2)),
        savingsRate: parseFloat(avgSavingsRate.toFixed(2)),
      },
      percentile: {
        income: 0,
        spending: 0,
        savingsRate: 0,
      },
    };

    // Calculate percentiles
    if (employeeSummary) {
      const incomePercentile = companySummaries.filter((s) => s.totalIncome < employeeSummary.totalIncome).length / companySummaries.length * 100;
      const spendingPercentile = companySummaries.filter((s) => s.totalSpending < employeeSummary.totalSpending).length / companySummaries.length * 100;
      const savingsPercentile = companySummaries.filter((s) => s.savingsRate < employeeSummary.savingsRate).length / companySummaries.length * 100;

      comparison.percentile = {
        income: parseFloat(incomePercentile.toFixed(1)),
        spending: parseFloat(spendingPercentile.toFixed(1)),
        savingsRate: parseFloat(savingsPercentile.toFixed(1)),
      };
    }

    return res.status(200).json({
      success: true,
      data: comparison,
    });
  } catch (error) {
    console.error("❌ Error in compareWithAverage:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to compare with average",
      error: error.message,
    });
  }
};

/**
 * Get session analytics for CFO
 * GET /api/analytics/sessions/cfo/:cfoId
 */
export const getCfoSessionAnalytics = async (req, res) => {
  try {
    const { cfoId } = req.params;
    const { startDate, endDate } = req.query;

    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.date = {};
      if (startDate) dateFilter.date.$gte = new Date(startDate);
      if (endDate) dateFilter.date.$lte = new Date(endDate);
    }

    const sessions = await Session.find({
      cfo: cfoId,
      ...dateFilter,
    }).populate("employee", "name email");

    const analytics = {
      totalSessions: sessions.length,
      byStatus: {
        scheduled: sessions.filter((s) => s.status === "scheduled").length,
        completed: sessions.filter((s) => s.status === "completed").length,
        cancelled: sessions.filter((s) => s.status === "cancelled").length,
      },
      upcomingSessions: sessions.filter((s) => s.status === "scheduled" && new Date(s.date) > new Date()).length,
      recentSessions: sessions
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 10)
        .map((s) => ({
          id: s._id,
          employee: s.employee,
          date: s.date,
          status: s.status,
          notes: s.notes,
        })),
    };

    return res.status(200).json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    console.error("❌ Error in getCfoSessionAnalytics:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch session analytics",
      error: error.message,
    });
  }
};
