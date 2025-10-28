import { Schema, model } from "mongoose";
import bcrypt from "bcrypt";

const cfoSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/.+\@.+\..+/, "Please fill a valid email address"],
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
    },
    phoneNumber: {
      type: String,
      default: "",
    },
    userType: {
      type: String,
      default: "CFO",
      immutable: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    languages: {
      type: [String],
      required: true,
      default: ["Hindi"],
    },
    description: {
      type: String,
      required: true,
    },
    profileImage: {
      type: String,
      default:
        "https://res.cloudinary.com/dkxmpxisw/image/upload/v1760088912/20171206_01_idne0o.jpg",
    },
    qualification: {
      type: [String],
      required: true,
      default: ["MBA Finance"],
    },
    available_slots: {
      type: Schema.Types.Mixed,
      default: {}
    },
    reviews: [
      {
        type: Schema.Types.ObjectId,
        ref: "Review",
      },
    ],
  },
  {
    timestamps: true,
  },
);

cfoSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  this.password = await bcrypt.hash(this.password, 10);
  next();
});

cfoSchema.methods.isPasswordCorrect = async function (password) {
  return await bcrypt.compare(password, this.password);
};

const CFO = model("CFO", cfoSchema);

export default CFO;
