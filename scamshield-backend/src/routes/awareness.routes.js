import { Router } from "express";
import { getAwareness } from "../controllers/awareness.controller.js";

const router = Router();

router.route("/").get(getAwareness);

export default router;
