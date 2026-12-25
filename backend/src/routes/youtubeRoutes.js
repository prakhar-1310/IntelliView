import express from "express";
import axios from "axios";
import { ENV } from "../lib/env.js";
import { protectRoute } from "../middleware/protectRoute.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = express.Router();

/** The best matching video for ?q=..., as { videoId }. videoId is null when nothing was found. */
router.get("/search", protectRoute, rateLimit({ max: 15, windowMs: 60 * 60_000 }), async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: "Search text is required" });
  if (!ENV.YOUTUBE_API_KEY) return res.status(500).json({ error: "YouTube API key not set" });

  const { data } = await axios.get("https://www.googleapis.com/youtube/v3/search", {
    params: { part: "snippet", q, type: "video", maxResults: 1, key: ENV.YOUTUBE_API_KEY },
  });
  res.json({ videoId: data.items?.[0]?.id.videoId ?? null });
});

export default router;
