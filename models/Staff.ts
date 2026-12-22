import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const StaffSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    // Explicitly clearing the signature must not restore the Google display name.
    coachName: { type: String, trim: true, maxlength: 80 },
    coachTitle: { type: String, trim: true, maxlength: 80 },
    plan: { type: String, enum: ["free", "pro"], default: "pro" },
    selfRegistered: { type: Boolean, default: false, immutable: true },
    aiScanCount: { type: Number, min: 0, default: 0 },
    aiScanResetAt: { type: Date, default: null },
    googleSubject: { type: String, select: false },
    disabledAt: { type: Date, default: null },
    roles: {
      type: [{ type: String, enum: ["admin", "teacher"] }],
      required: true,
    },
  },
  { timestamps: true },
);

if (models.Staff) {
  delete models.Staff;
}

const Staff = models.Staff || model("Staff", StaffSchema);

export default Staff;
