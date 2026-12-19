import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Report } from "../models/report.model.js";

// rejected reports are not counted anywhere in the public numbers
const getStats = asyncHandler(async (req, res) => {
    const [r] = await Report.aggregate([
        { $match: { status: { $ne: "Rejected" } } },
        {
            $facet: {
                totals: [
                    {
                        $group: {
                            _id: null,
                            totalReports: { $sum: 1 },
                            verifiedReports: { $sum: { $cond: [{ $eq: ["$status", "Verified"] }, 1, 0] } },
                        },
                    },
                ],
                entities: [{ $group: { _id: "$entity" } }, { $count: "n" }],
                byCategory: [
                    { $group: { _id: "$category", count: { $sum: 1 } } },
                    { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "c" } },
                    { $unwind: "$c" },
                    { $project: { _id: 0, category: "$c.name", count: 1 } },
                    { $sort: { count: -1 } },
                ],
            },
        },
    ]);

    const data = {
        totalReports: r.totals[0]?.totalReports || 0,
        verifiedReports: r.totals[0]?.verifiedReports || 0,
        totalEntities: r.entities[0]?.n || 0,
        byCategory: r.byCategory,
    };
    return res.status(200).json(new ApiResponse(200, data, "Stats fetched"));
});

export { getStats };
