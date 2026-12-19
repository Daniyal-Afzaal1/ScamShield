import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const verifyJWT = asyncHandler(async (req, _, next) => {
    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (!token) {
        throw new ApiError(401, "Unauthorized request");
    }

    let decodedToken;
    try {
        decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (error) {
        throw new ApiError(401, "Invalid access token");
    }

    const user = await User.findById(decodedToken._id).select("-password");
    if (!user) {
        throw new ApiError(401, "Invalid access token");
    }

    req.user = user;
    next();
});

// for routes guests may use: no token means guest, a bad token is still rejected
const optionalJWT = (req, res, next) => {
    if (!req.header("Authorization")) return next();
    return verifyJWT(req, res, next);
};

// use after verifyJWT
const verifyAdmin = (req, _, next) => {
    if (req.user?.role !== "admin") {
        return next(new ApiError(403, "Admin access only"));
    }
    next();
};

export { verifyJWT, optionalJWT, verifyAdmin };
