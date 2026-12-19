import fs from "fs/promises";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { normalizeValue } from "../utils/normalize.js";
import { uploadEvidence } from "../utils/cloudinary.js";
import { validateReport } from "../validations/report.validation.js";
import { Category } from "../models/category.model.js";
import { Entity } from "../models/entity.model.js";
import { Report } from "../models/report.model.js";

const createReport = asyncHandler(async (req, res) => {
    const file = req.file;

    try {
        const { type, value, category, description } = req.body || {};

        const errors = validateReport({ type, value, category, description });
        if (Object.keys(errors).length) {
            throw new ApiError(400, "Invalid report", errors);
        }

        const categoryDoc = await Category.findOne({ name: category });
        if (!categoryDoc) {
            throw new ApiError(400, "Invalid report", { category: "Choose a valid category" });
        }

        const evidence = file ? await uploadEvidence(file) : null;

        // one entity per type + normalized value, so repeat reports group together
        const now = new Date();
        const entity = await Entity.findOneAndUpdate(
            { type, normalizedValue: normalizeValue(type, value) },
            {
                $setOnInsert: { value: value.trim(), firstReportedAt: now },
                $set: { lastReportedAt: now },
            },
            { upsert: true, returnDocument: "after" }
        );

        // status is never taken from the request, new reports are always Unverified
        const report = await Report.create({
            entity: entity._id,
            user: req.user?._id ?? null,
            category: categoryDoc._id,
            description: description.trim(),
            evidence,
        });

        return res
            .status(201)
            .json(new ApiResponse(201, { id: report._id, entityId: entity._id, status: report.status }, "Report submitted"));
    } finally {
        if (file) await fs.unlink(file.path).catch(() => {});
    }
});

const getMyReports = asyncHandler(async (req, res) => {
    const reports = await Report.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .populate("entity", "type value")
        .populate("category", "name");

    const items = reports.map((r) => ({
        id: r._id,
        value: r.entity.value,
        type: r.entity.type,
        category: r.category.name,
        status: r.status,
        adminNote: r.adminNote,
        createdAt: r.createdAt,
    }));

    return res.status(200).json(new ApiResponse(200, items, "Your reports fetched"));
});

export { createReport, getMyReports };
