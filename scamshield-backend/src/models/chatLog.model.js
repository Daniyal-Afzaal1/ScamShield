import mongoose, { Schema } from "mongoose";

const chatLogSchema = new Schema(
    {
        user: { type: Schema.Types.ObjectId, ref: "User", default: null },
        message: { type: String, required: true },
        reply: { type: String, required: true },
    },
    { timestamps: true }
);

export const ChatLog = mongoose.model("ChatLog", chatLogSchema);
