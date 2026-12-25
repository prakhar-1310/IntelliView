import { getAuth } from "@clerk/express";
import User from "../models/User.js";
import { createUserFromClerk } from "../lib/users.js";

// Answers with JSON 401 instead of Clerk's requireAuth(), which redirects API calls to a page.
export const protectRoute = async (req, res, next) => {
  try {
    const { userId: clerkId } = getAuth(req);
    if (!clerkId) return res.status(401).json({ message: "Unauthorized - please sign in" });

    req.user = (await User.findOne({ clerkId })) ?? (await createUserFromClerk(clerkId));
    next();
  } catch (error) {
    // the account was deleted in Clerk, but the browser still holds a valid token
    if (error.status === 404) return res.status(401).json({ message: "Account not found - please sign in again" });
    console.error("Error in protectRoute middleware", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
