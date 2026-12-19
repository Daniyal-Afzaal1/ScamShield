import mongoose from "mongoose";
import { ENTITY_TYPES } from "../constants.js";

const entitySchema = new mongoose.Schema({
    type: { type: String, enum: ENTITY_TYPES, required: true },
    value: { type: String, required: true, trim: true },
    normalizedValue: { type: String, required: true },
    firstReportedAt: { type: Date, default: Date.now },
    lastReportedAt: { type: Date, default: Date.now },
});

entitySchema.index({ type: 1, normalizedValue: 1 }, { unique: true });

export const Entity = mongoose.model("Entity", entitySchema);
