import { model, Schema } from "mongoose";

const spendingSummarySchema = new Schema(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
      unique: true,
      index: true,
    },
    // Overall financial summary
    totalSpending: {
      type: Number,
      default: 0,
    },
    totalIncome: {
      type: Number,
      default: 0,
    },
    savingsRate: {
      type: Number,
      default: 0,
    }, // (Income - Spending) / Income * 100
    netSavings: {
      type: Number,
      default: 0,
    }, // Income - Spending

    // Category-wise breakdown - dynamic categories
    categories: {
      type: Map,
      of: Number,
      default: new Map()
    },
    // Monthly breakdown (last 12 months)
    monthlyData: [
      new Schema({
        month: String, // Format: "YYYY-MM"
        income: { type: Number, default: 0 },
        spending: { type: Number, default: 0 },
        savings: { type: Number, default: 0 },
        transactionCount: { type: Number, default: 0 },
        categories: {
          type: Map,
          of: Number,
          default: new Map()
        }, // Category-wise spending for this month
      }, { _id: false }), // Disable _id generation for subdocuments
    ],

    // Statistics
    averageMonthlySpending: {
      type: Number,
      default: 0,
    },
    averageMonthlyIncome: {
      type: Number,
      default: 0,
    },
    largestTransaction: {
      amount: { type: Number, default: 0 },
      merchant: { type: String, default: "" },
      date: { type: Date, default: null },
      type: { type: String, enum: ["CREDIT", "DEBIT"], default: "DEBIT" },
    },
    mostFrequentCategory: String,
    totalTransactions: {
      type: Number,
      default: 0,
    },

    // Last updated timestamp
    lastCalculated: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Method to calculate savings rate
spendingSummarySchema.methods.calculateSavingsRate = function () {
  if (this.totalIncome > 0) {
    this.savingsRate =
      ((this.totalIncome - this.totalSpending) / this.totalIncome) * 100;
    this.netSavings = this.totalIncome - this.totalSpending;
  } else {
    this.savingsRate = 0;
    this.netSavings = -this.totalSpending;
  }
};

const SpendingSummary = model("SpendingSummary", spendingSummarySchema);

export default SpendingSummary;
