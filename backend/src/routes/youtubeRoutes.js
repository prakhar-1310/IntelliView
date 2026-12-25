import express from 'express';
import axios from 'axios';
import { protectRoute } from '../middleware/protectRoute.js';
import { rateLimit } from '../middleware/rateLimit.js';
const router = express.Router();

// GET /api/youtube/search?q=QUERY
router.get('/search', protectRoute, rateLimit({ max: 15, windowMs: 60 * 60_000 }), async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Search text is required' });
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'YouTube API key not set in backend .env' });
  }
  try {
    const response = await axios.get('https://www.googleapis.com/youtube/v3/search', {
      params: {
        part: 'snippet',
        q,
        type: 'video',
        maxResults: 1,
        key: apiKey,
      },
    });
    res.json(response.data);
  } catch (err) {
    res.status(500).json({ error: 'YouTube API error' });
  }
});

export default router;
