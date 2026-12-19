import { Router } from "express";
import { getTrendingEntities, searchEntities, getEntityById } from "../controllers/entity.controller.js";

const router = Router();

router.route("/trending").get(getTrendingEntities); // must stay above "/:id"
router.route("/").get(searchEntities);
router.route("/:id").get(getEntityById);

export default router;
