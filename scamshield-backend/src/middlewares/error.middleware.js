import { ApiError } from "../utils/ApiError.js";

const notFound = (req, _, next) => {
    next(new ApiError(404, "Route not found"));
};

const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message;

    if (err.name === "MulterError") {
        statusCode = 400;
        message = "Invalid evidence file";
        err.errors = {
            evidence: err.code === "LIMIT_FILE_SIZE" ? "File must be 5 MB or smaller" : "Upload one file only",
        };
    }

    if (err.code === 11000) {
        statusCode = 409;
        message = "Already exists";
    }

    if (statusCode >= 500) {
        console.error(err);
        message = "Something went wrong";
    }

    res.status(statusCode).json({ success: false, message, errors: err.errors || {} });
};

export { notFound, errorHandler };
