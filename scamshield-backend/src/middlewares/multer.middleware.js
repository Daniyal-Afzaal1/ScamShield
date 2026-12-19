import fs from "fs";
import multer from "multer";
import { fileTypeFromFile } from "file-type";
import { ApiError } from "../utils/ApiError.js";

const TEMP_DIR = "./temp"; // outside any public folder, so files are never served
const ALLOWED_MIME = ["image/png", "image/jpeg", "application/pdf"];

fs.mkdirSync(TEMP_DIR, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, TEMP_DIR),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}`),
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        if (!ALLOWED_MIME.includes(file.mimetype)) {
            return cb(new ApiError(400, "Invalid evidence file", { evidence: "Only PNG, JPG or PDF allowed" }));
        }
        cb(null, true);
    },
});

// the browser's mimetype can be faked, so we read the real file type from its first bytes
const checkEvidenceType = async (req, _, next) => {
    if (!req.file) return next();
    try {
        const detected = await fileTypeFromFile(req.file.path);
        if (!detected || !ALLOWED_MIME.includes(detected.mime)) {
            fs.unlink(req.file.path, () => {});
            return next(new ApiError(400, "Invalid evidence file", { evidence: "Only PNG, JPG or PDF allowed" }));
        }
        req.file.detectedMime = detected.mime;
        next();
    } catch (error) {
        fs.unlink(req.file.path, () => {});
        next(error);
    }
};

export { upload, checkEvidenceType };
