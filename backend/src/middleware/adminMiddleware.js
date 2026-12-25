import { ENV } from "../lib/env.js";

const ADMIN_EMAILS = (ENV.ADMIN_EMAILS || "monu012as@gmail.com,prakharshahi9935@gmail.com")
  .split(",")
  .map((email) => email.trim().toLowerCase());

export const isAdminUser = (user) => ADMIN_EMAILS.includes(user.email?.toLowerCase());

export const requireAdmin = (req, res, next) => {
  if (!isAdminUser(req.user)) {
    return res.status(403).json({ message: "Access denied. Admin privileges required." });
  }
  next();
};
