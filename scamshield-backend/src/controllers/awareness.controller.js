import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { AwarenessArticle } from "../models/awarenessArticle.model.js";

const getAwareness = asyncHandler(async (req, res) => {
    const articles = await AwarenessArticle.find().sort({ createdAt: 1 }).populate("category", "name");

    const items = articles.map((a) => ({ id: a._id, category: a.category.name, title: a.title, body: a.body }));
    return res.status(200).json(new ApiResponse(200, items, "Articles fetched"));
});

export { getAwareness };
