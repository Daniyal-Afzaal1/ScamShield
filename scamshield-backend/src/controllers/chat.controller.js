import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { isEmpty } from "../validations/common.validation.js";
import { getChatReply } from "../utils/chatReply.js";
import { ChatLog } from "../models/chatLog.model.js";

const sendChatMessage = asyncHandler(async (req, res) => {
    const { message } = req.body || {};

    if (isEmpty(message) || message.trim().length > 500) {
        throw new ApiError(400, "Invalid message", { message: "Write a message of up to 500 characters" });
    }

    // last few turns so the assistant can follow the conversation
    const history = (Array.isArray(req.body.history) ? req.body.history : [])
        .slice(-6)
        .filter((m) => m && typeof m.content === "string" && m.content.trim())
        .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content.trim().slice(0, 500) }));

    const reply = await getChatReply(message.trim(), history);
    await ChatLog.create({ user: req.user?._id ?? null, message: message.trim(), reply });

    return res.status(200).json(new ApiResponse(200, { reply }, "Reply generated"));
});

export { sendChatMessage };
