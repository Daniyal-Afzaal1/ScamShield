import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { isEmpty, isEmailCorrect } from "../validations/common.validation.js";
import { User } from "../models/user.model.js";

const toPublicUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role });

const sendAuth = (res, statusCode, user, message) =>
    res
        .status(statusCode)
        .json(new ApiResponse(statusCode, { token: user.generateAccessToken(), user: toPublicUser(user) }, message));

const registerUser = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body || {};
    const errors = {};

    if (isEmpty(name)) errors.name = "Name is required";
    if (isEmpty(email) || !isEmailCorrect(email.trim())) errors.email = "Provide a correct email";
    if (isEmpty(password) || password.length < 8) errors.password = "Use at least 8 characters";

    if (Object.keys(errors).length) {
        throw new ApiError(400, "Invalid details", errors);
    }

    if (await User.findOne({ email: email.trim().toLowerCase() })) {
        throw new ApiError(409, "Email already exists", { email: "Email already exists" });
    }

    // role is never taken from the request, so nobody can register as admin
    const user = await User.create({ name, email, password });

    return sendAuth(res, 201, user, "User registered successfully");
});

const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    // the type check also blocks query operators like { "$ne": null }
    if (isEmpty(email) || isEmpty(password)) {
        throw new ApiError(400, "Email and password are required");
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user || !(await user.isPasswordCorrect(password))) {
        throw new ApiError(401, "Invalid email or password");
    }

    return sendAuth(res, 200, user, "User logged in successfully");
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res.status(200).json(new ApiResponse(200, toPublicUser(req.user), "Current user fetched"));
});

export { registerUser, loginUser, getCurrentUser };
