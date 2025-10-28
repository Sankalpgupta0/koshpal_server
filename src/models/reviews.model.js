import { Schema, model } from "mongoose";

const reviewSchema = new Schema(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    cfoId: {
      type: Schema.Types.ObjectId,
      ref: "CFO",
      required: true,
    },
    reviewText: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

const Review = model("Review", reviewSchema);
export default Review;
