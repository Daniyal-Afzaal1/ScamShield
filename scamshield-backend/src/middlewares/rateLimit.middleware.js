import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { ApiError } from "../utils/ApiError.js";

// per logged-in user, or per IP for guests
const makeLimiter = (limit, message) =>
    rateLimit({
        windowMs: 60 * 60 * 1000,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        skipFailedRequests: true, // a typo that gets rejected does not use up one of the user's reports
        keyGenerator: (req) => (req.user ? String(req.user._id) : ipKeyGenerator(req.ip)),
        handler: (req, res, next) => next(new ApiError(429, message)),
    });

const reportLimiter = makeLimiter(5, "Too many reports, try again later");
const chatLimiter = makeLimiter(30, "Too many messages, try again later");

export { reportLimiter, chatLimiter };
