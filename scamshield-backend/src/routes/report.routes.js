import { Router } from "express";
import { createReport, getMyReports } from "../controllers/report.controller.js";
import { verifyJWT, optionalJWT } from "../middlewares/auth.middleware.js";
import { reportLimiter } from "../middlewares/rateLimit.middleware.js";
import { upload, checkEvidenceType } from "../middlewares/multer.middleware.js";

const router = Router();

router.route("/").post(optionalJWT, reportLimiter, upload.single("evidence"), checkEvidenceType, createReport);
router.route("/mine").get(verifyJWT, getMyReports);

export default router;
