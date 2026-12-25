import { getCodeForcesStats, getLeetCodeStats } from "../lib/codingPlatforms.js";
import User from "../models/User.js";

const PLATFORMS = { leetcode: getLeetCodeStats, codeforces: getCodeForcesStats };
const PROFILE_FIELDS = ["leetcode", "codeforces", "codechef", "location", "university", "about"];

export async function getPlatformStats(req, res) {
  const { platform, username } = req.query;

  if (!Object.hasOwn(PLATFORMS, platform) || !username) {
    return res.status(400).json({ message: "A supported platform and a username are required" });
  }

  const stats = await PLATFORMS[platform](username);
  if (!stats) {
    return res.status(404).json({
      message: `Could not load '${username}' from ${platform}. Please check the username or try again later.`,
    });
  }
  res.json({ stats });
}

export function getUsernames(req, res) {
  res.json({ usernames: req.user.codefolioUsernames });
}

export async function saveUsernames(req, res) {
  const codefolioUsernames = Object.fromEntries(
    PROFILE_FIELDS.map((field) => [field, String(req.body[field] || "").trim()])
  );
  await User.updateOne({ _id: req.user._id }, { codefolioUsernames });

  res.json({ usernames: codefolioUsernames });
}
