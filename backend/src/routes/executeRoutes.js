import express from "express";
import { isSupportedLanguage, runCode, RunnerUnavailableError } from "../lib/wandbox.js";
import { protectRoute } from "../middleware/protectRoute.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = express.Router();

const MAX_SOURCE_BYTES = 50_000;

router.post("/", protectRoute, rateLimit({ max: 10, windowMs: 60_000 }), async (req, res) => {
  const { language, code } = req.body ?? {};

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
    res.json(await runCode(language, code));
  } catch (error) {
    if (!(error instanceof RunnerUnavailableError)) throw error;

    console.error("Execution error:", error.message);
    res.status(503).json({ error: "The code runner is unavailable right now. Please try again in a minute." });
  }
});

export default router;
