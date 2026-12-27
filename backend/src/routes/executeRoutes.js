import express from "express";
import mongoose from "mongoose";
import { isSolution } from "../lib/acceptance.js";
import { recordActivity } from "../lib/activity.js";
import { isSupportedLanguage, runCode, RunnerUnavailableError } from "../lib/compiler.js";
import { protectRoute } from "../middleware/protectRoute.js";
import { rateLimit } from "../middleware/rateLimit.js";
import Problem from "../models/Problem.js";

const router = express.Router();

const MAX_SOURCE_BYTES = 50_000;

// The compiler service has 5,000 free runs a month for everyone together
const limits = [
  rateLimit({ max: 10, windowMs: 60_000 }),
  rateLimit({ max: 100, windowMs: 24 * 60 * 60_000 }),
];

const findProblem = (id) => (mongoose.isValidObjectId(id) ? Problem.findById(id, "expectedOutput") : null);

/** Body: { language, code }, and the problemId if the code is an answer to a problem. */
router.post("/", protectRoute, limits, async (req, res) => {
  const { language, code, problemId } = req.body ?? {};

  if (typeof code !== "string" || !code.trim()) {
    return res.status(400).json({ error: "No code provided" });
  }
  if (!isSupportedLanguage(language)) {
    return res.status(400).json({ error: `Unsupported language: ${language}` });
  }
  if (Buffer.byteLength(code) > MAX_SOURCE_BYTES) {
    return res.status(413).json({ error: "Code is too long to run" });
  }

  try {
    const [result, problem] = await Promise.all([runCode(language, code), findProblem(problemId)]);
    const isAccepted = isSolution(result, problem, language);
    res.json({ ...result, isAccepted });

    recordActivity({ user: req.user._id, type: "code_run", problem: problem?._id, language, isAccepted });
  } catch (error) {
    if (!(error instanceof RunnerUnavailableError)) throw error;

    console.error("Execution error:", error.message);
    res.status(503).json({ error: "The code runner is unavailable right now. Please try again in a minute." });
  }
});

export default router;
