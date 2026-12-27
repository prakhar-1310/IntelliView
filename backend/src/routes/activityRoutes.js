import express from "express";
import { getActivityStats } from "../lib/activity.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

/** My streaks, calendar and counters. `timezone` is a name like "Asia/Kolkata". */
router.get("/", protectRoute, async (req, res) => {
  res.json(await getActivityStats(req.user._id, req.query.timezone));
});

export default router;
