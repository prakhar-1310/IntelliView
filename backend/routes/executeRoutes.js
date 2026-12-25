import express from "express";
import { protectRoute } from "../src/middleware/protectRoute.js";
import { rateLimit } from "../src/middleware/rateLimit.js";
import { isSupportedLanguage, runCode, RunnerUnavailableError } from "../src/lib/wandbox.js";

const router = express.Router();

const MAX_SOURCE_BYTES = 50_000;

router.post("/", protectRoute, rateLimit({ max: 10, windowMs: 60_000 }), async (req, res) => {
  const { language, files } = req.body ?? {};
  const code = files?.[0]?.content;

  if (typeof code !== "string" || !code.trim()) {
    return res.status(400).json({ success: false, error: "No code provided" });
  }
  if (!isSupportedLanguage(language)) {
    return res.status(400).json({ success: false, error: `Unsupported language: ${language}` });
  }
  if (Buffer.byteLength(code) > MAX_SOURCE_BYTES) {
    return res.status(413).json({ success: false, error: "Code is too long to run" });
  }

  try {
    res.json({ run: await runCode(language, code) });
  } catch (error) {
    console.error("Execution error:", error.message);
    if (error instanceof RunnerUnavailableError) {
      return res.status(503).json({
        success: false,
        error: "The code runner is unavailable right now. Please try again in a minute.",
      });
    }
    res.status(500).json({ success: false, error: "Internal server error during execution" });
  }
});

export default router;
