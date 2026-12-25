import { getAuth } from "@clerk/express";
import User from "../models/User.js";

// Answers with JSON 401 instead of Clerk's requireAuth(), which redirects API calls to a page.
export const protectRoute = async (req, res, next) => {
  try {
    const { userId: clerkId } = getAuth(req);
    if (!clerkId) return res.status(401).json({ message: "Unauthorized - please sign in" });

    const user = await User.findOne({ clerkId });
    if (!user) return res.status(404).json({ message: "User not found" });

    req.user = user;
    next();
  } catch (error) {
    console.error("Error in protectRoute middleware", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
