import mongoose, { Schema } from "mongoose";
import { REPORT_STATUS } from "../constants.js";

const evidenceSchema = new Schema(
    {
        publicId: String,
        resourceType: String,
        format: String,
        mimeType: String,
        sizeBytes: Number,
    },
    { _id: false }
);

const reportSchema = new Schema(
    {
        entity: { type: Schema.Types.ObjectId, ref: "Entity", required: true, index: true },
        user: { type: Schema.Types.ObjectId, ref: "User", default: null }, // null for guests
        category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
        description: { type: String, required: true, trim: true, minlength: 15, maxlength: 2000 },
        status: { type: String, enum: REPORT_STATUS, default: "Unverified", index: true },
        adminNote: { type: String, trim: true, default: "" },
        reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
        reviewedAt: Date,
        evidence: { type: evidenceSchema, default: null },
    },
    { timestamps: true }
);

export const Report = mongoose.model("Report", reportSchema);
