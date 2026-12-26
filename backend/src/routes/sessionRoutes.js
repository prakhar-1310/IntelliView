import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { requireAdmin } from "../middleware/adminMiddleware.js";
import { rateLimit } from "../middleware/rateLimit.js";
import {
  createSession,
  endSession,
  inviteToSession,
  leaveSession,
  getActiveSessionCount,
  getMyActiveSessions,
  getMyRecentSessions,
  getSessionById,
  joinSession,
  joinSessionByCode,
  getAdminActiveSessions,
  cancelSessionAdmin,
  observeSessionAdmin,
} from "../controllers/sessionController.js";

const router = express.Router();

const inviteLimit = rateLimit({ max: 10, windowMs: 24 * 60 * 60_000 });

router.post("/", protectRoute, createSession);
router.get("/active", protectRoute, getActiveSessionCount);
router.get("/admin/active", protectRoute, requireAdmin, getAdminActiveSessions);
router.post("/admin/:id/cancel", protectRoute, requireAdmin, cancelSessionAdmin);
router.post("/admin/:id/observe", protectRoute, requireAdmin, observeSessionAdmin);
router.get("/my-active", protectRoute, getMyActiveSessions);
router.get("/my-recent", protectRoute, getMyRecentSessions);
router.post("/join/code/:code", protectRoute, joinSessionByCode);

router.get("/:id", protectRoute, getSessionById);
router.post("/:id/join", protectRoute, joinSession);
router.post("/:id/invite", protectRoute, inviteLimit, inviteToSession);
router.post("/:id/leave", protectRoute, leaveSession);
router.post("/:id/end", protectRoute, endSession);

export default router;
