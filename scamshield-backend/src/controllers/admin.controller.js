import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { getEvidenceUrl } from "../utils/cloudinary.js";
import { REPORT_STATUS } from "../constants.js";
import { Report } from "../models/report.model.js";

const getAdminReports = asyncHandler(async (req, res) => {
    const str = (v) => (typeof v === "string" ? v.trim() : "");
    const status = REPORT_STATUS.includes(str(req.query.status)) ? str(req.query.status) : "Unverified";
    const page = Math.max(parseInt(str(req.query.page)) || 1, 1);
    const limit = 10;

    // pending queue is oldest first so nothing waits forever
    const sortOrder = status === "Unverified" ? 1 : -1;

    const [reports, total] = await Promise.all([
        Report.find({ status })
            .sort({ createdAt: sortOrder })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("entity", "type value")
            .populate("category", "name")
            .populate("user", "name email"),
        Report.countDocuments({ status }),
    ]);

    const items = reports.map((r) => ({
        id: r._id,
        entityId: r.entity._id,
        type: r.entity.type,
        value: r.entity.value,
        category: r.category.name,
        description: r.description,
        status: r.status,
        adminNote: r.adminNote,
        createdAt: r.createdAt,
        reporter: r.user ? { id: r.user._id, name: r.user.name, email: r.user.email } : null, // null = guest
        evidence: r.evidence ? { url: getEvidenceUrl(r.evidence), format: r.evidence.format } : null,
    }));

    return res.status(200).json(new ApiResponse(200, { items, page, total }, "Reports fetched"));
});

const updateReportStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, note } = req.body || {};

    if (!["Verified", "Rejected"].includes(status)) {
        throw new ApiError(400, "Invalid status", { status: "Status must be Verified or Rejected" });
    }
    if (note !== undefined && (typeof note !== "string" || note.trim().length > 500)) {
        throw new ApiError(400, "Invalid note", { note: "Note must be text up to 500 characters" });
    }
    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(404, "Report not found");
    }

    const report = await Report.findByIdAndUpdate(
        id,
        { status, adminNote: note?.trim() || "", reviewedBy: req.user._id, reviewedAt: new Date() },
        { returnDocument: "after" }
    );
    if (!report) {
        throw new ApiError(404, "Report not found");
    }

    const data = {
        id: report._id,
        status: report.status,
        adminNote: report.adminNote,
        reviewedBy: report.reviewedBy,
        reviewedAt: report.reviewedAt,
    };
    return res.status(200).json(new ApiResponse(200, data, `Report ${status.toLowerCase()}`));
});

const getAdminStats = asyncHandler(async (req, res) => {
    const DAYS = 14;
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (DAYS - 1));

    const [pendingCount, perDay, topCategories] = await Promise.all([
        Report.countDocuments({ status: "Unverified" }),
        Report.aggregate([
            { $match: { createdAt: { $gte: since } } },
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
        ]),
        Report.aggregate([
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 },
            { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "c" } },
            { $unwind: "$c" },
            { $project: { _id: 0, category: "$c.name", count: 1 } },
        ]),
    ]);

    // days with no reports still appear as 0, so a chart has no gaps
    const counts = Object.fromEntries(perDay.map((d) => [d._id, d.count]));
    const reportsPerDay = Array.from({ length: DAYS }, (_, i) => {
        const d = new Date(since);
        d.setUTCDate(d.getUTCDate() + i);
        const date = d.toISOString().slice(0, 10);
        return { date, count: counts[date] || 0 };
    });

    return res.status(200).json(new ApiResponse(200, { pendingCount, reportsPerDay, topCategories }, "Admin stats fetched"));
});

export { getAdminReports, updateReportStatus, getAdminStats };
