import mongoose, { Schema } from "mongoose";

const awarenessArticleSchema = new Schema(
    {
        category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
        title: { type: String, required: true },
        body: { type: String, required: true },
    },
    { timestamps: true }
);

export const AwarenessArticle = mongoose.model("AwarenessArticle", awarenessArticleSchema);
