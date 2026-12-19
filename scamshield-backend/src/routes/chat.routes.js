import { Router } from "express";
import { sendChatMessage } from "../controllers/chat.controller.js";
import { optionalJWT } from "../middlewares/auth.middleware.js";
import { chatLimiter } from "../middlewares/rateLimit.middleware.js";

const router = Router();

router.route("/").post(optionalJWT, chatLimiter, sendChatMessage);

export default router;
