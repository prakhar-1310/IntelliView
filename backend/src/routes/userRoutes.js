import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { isAdminUser } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.get("/me", protectRoute, (req, res) => {
  res.status(200).json({ isAdmin: isAdminUser(req.user) });
});

export default router;
