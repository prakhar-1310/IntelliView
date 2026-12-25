import express from "express";
import { getPlatformStats, getUsernames, saveUsernames } from "../controllers/codefolioController.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();
router.use(protectRoute);

router.get("/platform", getPlatformStats);
router.get("/usernames", getUsernames);
router.post("/usernames", saveUsernames);

export default router;
