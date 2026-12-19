// Risk score rules (calculated on every request, never stored):
// each non-rejected report adds 10 (Unverified) or 30 (Verified), plus 10 if it has evidence, max 100.
// An entity with no verified report is capped at Medium, so unverified claims alone can never mark it High.
const MAX_UNVERIFIED_SCORE = 59;

const isVerified = { $eq: ["$status", "Verified"] };

// one row per entity: counts, risk, main category and status, built from non-rejected reports only
const entitySummaryStages = () => [
    { $match: { status: { $ne: "Rejected" } } },
    {
        $group: {
            _id: { entity: "$entity", category: "$category" },
            n: { $sum: 1 },
            score: {
                $sum: {
                    $add: [
                        { $cond: [isVerified, 30, 10] },
                        { $cond: [{ $eq: [{ $type: "$evidence" }, "object"] }, 10, 0] },
                    ],
                },
            },
            verified: { $sum: { $cond: [isVerified, 1, 0] } },
            last: { $max: "$createdAt" },
        },
    },
    { $sort: { n: -1, last: -1 } }, // so $first picks the most reported category
    {
        $group: {
            _id: "$_id.entity",
            category: { $first: "$_id.category" },
            reportCount: { $sum: "$n" },
            score: { $sum: "$score" },
            verified: { $sum: "$verified" },
            lastReportedAt: { $max: "$last" },
        },
    },
    {
        $addFields: {
            riskScore: {
                $min: [100, { $cond: [{ $gt: ["$verified", 0] }, "$score", { $min: ["$score", MAX_UNVERIFIED_SCORE] }] }],
            },
            status: { $cond: [{ $gt: ["$verified", 0] }, "Verified", "Unverified"] },
        },
    },
    {
        $addFields: {
            riskLevel: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$riskScore", 60] }, then: "High" },
                        { case: { $gte: ["$riskScore", 30] }, then: "Medium" },
                    ],
                    default: "Low",
                },
            },
        },
    },
    { $lookup: { from: "entities", localField: "_id", foreignField: "_id", as: "entity" } },
    { $unwind: "$entity" },
    { $lookup: { from: "categories", localField: "category", foreignField: "_id", as: "category" } },
    { $unwind: "$category" },
];

// the shape the frontend expects
const entityProjectStage = {
    $project: {
        _id: 0,
        id: "$_id",
        type: "$entity.type",
        value: "$entity.value",
        category: "$category.name",
        reportCount: 1,
        status: 1,
        riskScore: 1,
        riskLevel: 1,
        lastReportedAt: { $dateToString: { format: "%Y-%m-%d", date: "$lastReportedAt" } },
    },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export { entitySummaryStages, entityProjectStage, escapeRegex };
