import { Router } from "express";
import { getAdminReports, updateReportStatus, getAdminStats } from "../controllers/admin.controller.js";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT, verifyAdmin); // every admin route needs a logged-in admin

router.route("/reports").get(getAdminReports);
router.route("/reports/:id/status").patch(updateReportStatus);
router.route("/stats").get(getAdminStats);

export default router;
