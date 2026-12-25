import express from 'express';
import { getPlatformStats, getAllPlatformStats, saveUsernames, getUsernames } from '../controllers/codefolioController.js';
import { protectRoute } from '../middleware/protectRoute.js';

const router = express.Router();

// Get stats for a specific platform
router.get('/platform', getPlatformStats);

// Get stats for all platforms
router.post('/all', getAllPlatformStats);

// Save CodeFolio usernames
router.post('/usernames', protectRoute, saveUsernames);

// Get CodeFolio usernames
router.get('/usernames', protectRoute, getUsernames);

export default router;
