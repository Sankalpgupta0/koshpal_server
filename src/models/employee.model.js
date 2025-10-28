import { model, Schema } from "mongoose";
import bcrypt from "bcrypt";
import Company from "./company.model.js";

const employeeSchema = new Schema(
  {
    companyId: {
      type : Schema.Types.ObjectId,
      ref : Company,
      required: true
    }, // Reference to employer (HR)
    name: String,
    email: String,
    phone: String,
    password: String,
    userType: {
      type: String,
      default: "Employee",
      immutable: true,
    },

    // optional fields for analytics / insights
    salary: {
      type: Number,
      default: 0
    },
    budget: {
      type: Number,
      default: 0
    },
    department: String,
    dateJoined: Date,
    lastLogin: Date,

    // Financial data references
    spendingSummary: {
      type: Schema.Types.ObjectId,
      ref: "SpendingSummary",
    },
    transactions: [
      {
        type: Schema.Types.ObjectId,
        ref: "Transaction",
      },
    ],

    // Session references
    bookedSessions: [
      {
        type: Schema.Types.ObjectId,
        ref: "Session",
      },
    ], // from sessions collection
    createdAt: Date,
    updatedAt: Date,
  },
  { timestamps: true },
);

employeeSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  this.password = await bcrypt.hash(this.password, 10);
  next();
});

employeeSchema.methods.isPasswordCorrect = async function (password) {
  return await bcrypt.compare(password, this.password);
};

const Employee = model("Employee", employeeSchema);

export default Employee;
