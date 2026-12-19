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

    const reply = await getChatReply(message.trim());
    await ChatLog.create({ user: req.user?._id ?? null, message: message.trim(), reply });

    return res.status(200).json(new ApiResponse(200, { reply }, "Reply generated"));
});

export { sendChatMessage };
