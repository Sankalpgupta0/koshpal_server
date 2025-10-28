import { Schema, model } from "mongoose";

// Store session time as Unix timestamp (milliseconds)
const sessionSchema = new Schema(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    coach: {
      type: Schema.Types.ObjectId,
      ref: "CFO",
      required: true,
    },
    timestamp: {
      type: Number, // Unix timestamp in milliseconds
      required: true,
      get: (v) => new Date(v),  // Return as Date object when reading
      set: (v) => new Date(v).getTime(), // Store as timestamp
    },
    status: {
      type: String,
      enum: ["booked", "completed", "cancelled"],
      default: "booked",
    },
    notes: { type: String, default: "" },
    meetingLink: { type: String, default: "" },
    reminderSent5m: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

const Session = model("Session", sessionSchema);
export default Session;
