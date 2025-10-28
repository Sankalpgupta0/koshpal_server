import { model, Schema } from "mongoose";

const transactionSchema = new Schema(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
      index: true,
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
    sender: String,
    messageBody: String,
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "INR",
    },
    txnType: {
      type: String,
      enum: ["CREDIT", "DEBIT"],
      required: true,
    },
    timestampMs: {
      type: Number,
      required: true,
    },
    transactionDate: {
      type: Date,
      required: true,
    },
    accountLast4: String,
    merchant: String,
    categoryId: String,
    categoryName: String,
    upiRef: String,
    bank: String,
    isStarred: {
      type: Boolean,
      default: false,
    },
    includeInCashFlow: {
      type: Boolean,
      default: true,
    },
    source: {
      type: String,
      default: "sms",
    },
    appVersion: String,
    deviceId: String,
  },
  { timestamps: true }
);

// Index for efficient querying
transactionSchema.index({ employeeId: 1, transactionDate: -1 });
transactionSchema.index({ employeeId: 1, categoryId: 1 });
transactionSchema.index({ employeeId: 1, txnType: 1 });

const Transaction = model("Transaction", transactionSchema);

export default Transaction;
