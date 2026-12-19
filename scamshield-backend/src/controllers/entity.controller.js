import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { normalizeValue } from "../utils/normalize.js";
import { entitySummaryStages, entityProjectStage, escapeRegex } from "../utils/entityQuery.js";
import { ENTITY_TYPES } from "../constants.js";
import { Report } from "../models/report.model.js";

const getTrendingEntities = asyncHandler(async (req, res) => {
    const items = await Report.aggregate([
        ...entitySummaryStages(),
        { $sort: { riskScore: -1, lastReportedAt: -1 } },
        { $limit: 8 },
        entityProjectStage,
    ]);

    return res.status(200).json(new ApiResponse(200, items, "Trending entities fetched"));
});

const searchEntities = asyncHandler(async (req, res) => {
    const { q, type, category, status, sort } = req.query;
    // query values must be plain strings (blocks ?type[$ne]=x style tricks)
    const str = (v) => (typeof v === "string" ? v.trim() : "");

    const page = Math.max(parseInt(str(req.query.page)) || 1, 1);
    const limit = Math.min(Math.max(parseInt(str(req.query.limit)) || 10, 1), 50);

    const filters = {};
    if (ENTITY_TYPES.includes(str(type))) filters["entity.type"] = str(type);
    if (str(category)) filters["category.name"] = str(category);
    if (["Verified", "Unverified"].includes(str(status))) filters.status = str(status);

    if (str(q)) {
        // match the text as typed, and also in its normalized form (phone / link)
        const raw = str(q).toLowerCase();
        const candidates = [raw, normalizeValue("URL", raw)];
        if (/\d{3}/.test(raw)) candidates.push(normalizeValue("Phone", raw));
        filters.$or = [
            ...candidates.filter(Boolean).map((c) => ({ "entity.normalizedValue": { $regex: escapeRegex(c) } })),
            { "entity.value": { $regex: escapeRegex(str(q)), $options: "i" } },
        ];
    }

    const sortStage = str(sort) === "date" ? { lastReportedAt: -1 } : { riskScore: -1, lastReportedAt: -1 };

    const [result] = await Report.aggregate([
        ...entitySummaryStages(),
        { $match: filters },
        { $sort: sortStage },
        {
            $facet: {
                items: [{ $skip: (page - 1) * limit }, { $limit: limit }, entityProjectStage],
                total: [{ $count: "n" }],
            },
        },
    ]);

    const data = { items: result.items, page, total: result.total[0]?.n || 0 };
    return res.status(200).json(new ApiResponse(200, data, "Entities fetched"));
});

const getEntityById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(404, "Entity not found");
    }
    const entityId = new mongoose.Types.ObjectId(id);

    const [entity] = await Report.aggregate([
        { $match: { entity: entityId } },
        ...entitySummaryStages(),
        entityProjectStage,
    ]);
    if (!entity) {
        throw new ApiError(404, "Entity not found");
    }

    // public view: no reporter details, rejected reports hidden
    const reports = await Report.find({ entity: entityId, status: { $ne: "Rejected" } }).sort({ createdAt: -1 });
    entity.reports = reports.map((r) => ({
        id: r._id,
        description: r.description,
        status: r.status,
        createdAt: r.createdAt,
        hasEvidence: !!r.evidence,
    }));

    return res.status(200).json(new ApiResponse(200, entity, "Entity fetched"));
});

export { getTrendingEntities, searchEntities, getEntityById };
