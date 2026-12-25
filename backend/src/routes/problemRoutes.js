import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { requireAdmin } from "../middleware/adminMiddleware.js";
import { createProblem, getProblems, deleteProblem, updateProblem, getProblemById } from "../controllers/problemController.js";

const router = express.Router();

router.post("/", protectRoute, createProblem);
router.get("/", protectRoute, getProblems);
router.get("/:id", protectRoute, getProblemById);
router.put("/:id", protectRoute, requireAdmin, updateProblem);
router.delete("/:id", protectRoute, requireAdmin, deleteProblem);

export default router;