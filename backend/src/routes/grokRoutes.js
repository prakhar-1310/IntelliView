import express from "express";
import axios from "axios";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { ENV } from "../lib/env.js";
import { protectRoute } from "../middleware/protectRoute.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = express.Router();

// These endpoints spend our AI quota: signed-in users only, with a limit for each of them
router.use(protectRoute, rateLimit({ max: 40, windowMs: 60 * 60_000 }));

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_INPUT_CHARS = 12_000;
const MAX_QUESTIONS = 10;

// Groq counts prompt + max_tokens against a per-minute limit that can be as low as 8K,
// so grow the reply with the number of questions but keep the whole request under it.
const REQUEST_TOKEN_BUDGET = 7500;
const replyTokens = (wanted, prompt) =>
  Math.max(1500, Math.min(wanted, REQUEST_TOKEN_BUDGET - Math.ceil(prompt.length / 3.5)));

const shorten = (text, maxChars = MAX_INPUT_CHARS) => String(text).slice(0, maxChars);

/** Sends a prompt to Groq and returns the answer as text ("" if it was empty). */
async function askAI(prompt, options) {
  const { data } = await axios.post(
    GROQ_URL,
    {
      model: "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }],
      reasoning_effort: "low",
      ...options, // max_tokens includes the model's reasoning, not just the visible answer
    },
    { headers: { Authorization: `Bearer ${ENV.GROK_API_KEY}` } }
  );
  return data.choices?.[0]?.message?.content?.trim() || "";
}

/** Parses an AI answer that should be JSON but may be wrapped in a Markdown code block. */
const parseJson = (text) => JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, ""));

/** Wraps a route that needs Groq: checks the key, and turns any failure into one clear message. */
const aiRoute = (failureMessage, handler) => async (req, res) => {
  if (!ENV.GROK_API_KEY) return res.status(500).json({ error: "Grok API key not set" });

  try {
    await handler(req, res);
  } catch (error) {
    console.error(`${failureMessage}:`, error.response?.data || error.message);
    res.status(500).json({ error: failureMessage });
  }
};

// ── HINTS ────────────────────────────────────────────────────────────────────
router.post("/hint", aiRoute("Failed to fetch hint", async (req, res) => {
  const { description } = req.body;
  if (!description) return res.status(400).json({ error: "Description is required" });

  const prompt = `Give helpful hints for the following coding problem. Do not give the answer.

Description:
${shorten(description)}

Generate 3 progressively more detailed hints. Format your response as:
Hint 1: ...
Hint 2: ...
Hint 3: ...`;

  const text = await askAI(prompt, { max_tokens: 1500, temperature: 0.7 });

  // also accepts Markdown bold, as in **Hint 1:** ...
  const hints = text
    .split(/^\s*\*{0,2}Hint\s*\d+\*{0,2}\s*[:：]\s*\*{0,2}/gim)
    .map((hint) => hint.trim())
    .filter(Boolean);

  res.json({ hints: hints.length > 0 ? hints.slice(-3) : ["No hint available."] });
}));

// ── CODE REVIEW (the Debug button) ───────────────────────────────────────────
router.post("/debug", aiRoute("Failed to analyze code", async (req, res) => {
  const { code, language, description } = req.body;
  if (!code?.trim()) return res.status(400).json({ error: "Write some code first" });

  const prompt = `You are reviewing a ${language} solution to a coding problem.
${description ? `\nProblem:\n${shorten(description, 4000)}\n` : ""}
Code:
${shorten(code)}

List the mistakes and explain briefly why each one is wrong, then give the corrected code.
If the code is correct, say so. Write plain text without Markdown formatting.`;

  const analysis = await askAI(prompt, { max_tokens: replyTokens(3000, prompt), temperature: 0.2 });
  if (!analysis) throw new Error("The AI returned an empty answer");
  res.json({ analysis });
}));

// ── CUSTOM PROBLEM GENERATION ────────────────────────────────────────────────
router.post("/problem/generate", aiRoute("Failed to generate problem", async (req, res) => {
  const { topic, difficulty } = req.body;
  if (!topic || !difficulty) return res.status(400).json({ error: "Topic and difficulty are required" });

  const prompt = `You are an expert technical interviewer and software engineer.
Generate a complete coding interview problem based on the topic: "${topic}" and difficulty: "${difficulty}".

Return ONLY a valid JSON object. Do NOT include markdown blocks or any other text.
The JSON object must perfectly match this structure (use real problem content):
{
  "id": "a-unique-kebab-case-id-for-this-problem",
  "title": "A catchy title for the problem",
  "difficulty": "${difficulty}",
  "category": "${topic}",
  "description": {
    "text": "The full HTML or plaintext description of the problem.",
    "notes": ["Any additional notes or edge cases to consider."]
  },
  "examples": [
    {
      "input": "Example input",
      "output": "Example output",
      "explanation": "Example explanation"
    }
  ],
  "constraints": ["Constraint 1", "Constraint 2"],
  "starterCode": {
    "python": "def solve(nums):\\n    pass\\n\\nif __name__ == '__main__':\\n    # You can add test cases here\\n    print(solve([1, 2, 3]))",
    "java": "class Solution {\\n    public void solve() {\\n        // Implement solution here\\n    }\\n}\\n\\npublic class Main {\\n    public static void main(String[] args) {\\n        Solution sol = new Solution();\\n        // You can add test cases here\\n        sol.solve();\\n    }\\n}",
    "cpp": "#include <iostream>\\nusing namespace std;\\n\\nclass Solution {\\npublic:\\n    void solve() {\\n        // Implement solution here\\n    }\\n};\\n\\nint main() {\\n    Solution sol;\\n    // You can add test cases here\\n    sol.solve();\\n    return 0;\\n}"
  },
  "expectedOutput": {
    "python": "Expected output from python execution if we ran print statements",
    "java": "Expected output from java execution",
    "cpp": "Expected output from cpp execution"
  }
}`;

  const text = await askAI(prompt, {
    model: "llama-3.3-70b-versatile",
    reasoning_effort: undefined, // this model does not support it
    max_tokens: 4000,
    temperature: 0.7,
  });
  res.json({ problem: parseJson(text) });
}));

// ── MOCK INTERVIEW: questions ────────────────────────────────────────────────
router.post("/interview/questions", aiRoute("Failed to generate questions", async (req, res) => {
  const { topic, difficulty } = req.body;
  const count = Math.min(Math.trunc(Number(req.body.count)) || 0, MAX_QUESTIONS);
  if (!topic || !difficulty || count < 1) {
    return res.status(400).json({ error: "Topic, difficulty, and count are required" });
  }

  const prompt = `You are an expert technical interviewer. Generate exactly ${count} interview questions for a ${difficulty} level interview on the topic: "${topic}".

Return ONLY a valid JSON array — no markdown, no extra text, no explanation. Use exactly this format:
[
  {
    "id": 1,
    "question": "Your interview question here?",
    "idealAnswer": "A concise 2-3 sentence ideal answer covering the key concepts."
  }
]

Rules:
- Questions must match the ${difficulty} difficulty level
- Focus specifically on: ${topic}
- Make questions realistic and commonly asked in real tech interviews
- idealAnswer should be clear, concise, and technically accurate (2-4 sentences)
- Generate exactly ${count} questions, numbered 1 to ${count}`;

  const text = await askAI(prompt, { max_tokens: replyTokens(1500 + 300 * count, prompt), temperature: 0.7 });
  res.json({ questions: parseJson(text) });
}));

// ── MOCK INTERVIEW: evaluation ───────────────────────────────────────────────

/** Gemini's impression of the camera frames, or null: the report also works without it. */
async function analyzeVideoFrames(frames) {
  if (!frames?.length || !ENV.GEMINI_API_KEY) return null;

  const prompt = `Analyze these frames of a candidate taken during a mock interview.
Evaluate their body language and presentation based on these frames.
Return exactly and ONLY a JSON object (no markdown, no extra text) with this structure:
{
  "nervousness": "Low", // Low, Medium, or High
  "eyeContact": "Good", // Good, Fair, or Poor
  "attire": "Formal", // Formal, Business Casual, Casual, or Inappropriate
  "feedback": "2-3 sentence summary of their visual presentation."
}`;

  try {
    const model = new GoogleGenerativeAI(ENV.GEMINI_API_KEY).getGenerativeModel({ model: "gemini-2.5-flash" });
    // frames are data URLs: data:image/jpeg;base64,...
    const images = frames.map((frame) => ({ inlineData: { data: frame.split(",")[1], mimeType: "image/jpeg" } }));
    const { response } = await model.generateContent([prompt, ...images]);
    return parseJson(response.text());
  } catch (error) {
    console.error("Gemini visual analysis error:", error.message);
    return null;
  }
}

router.post("/interview/evaluate", aiRoute("Failed to evaluate interview", async (req, res) => {
  const { topic, difficulty, questionsAndAnswers, videoFrames } = req.body;
  if (!topic || !difficulty || !Array.isArray(questionsAndAnswers) || questionsAndAnswers.length === 0) {
    return res.status(400).json({ error: "Invalid request data" });
  }

  const qaFormatted = questionsAndAnswers
    .map(
      (qa, i) =>
        `Q${i + 1} (id: ${qa.id}): ${qa.question}\nCandidate's Answer: ${qa.candidateAnswer?.trim() || "(No answer provided)"}`
    )
    .join("\n\n");

  const prompt = `You are an expert technical interviewer evaluating a ${difficulty} level interview on: "${topic}".

Interview Q&A:
${qaFormatted}

Evaluate each answer carefully and return ONLY valid JSON — no markdown, no extra text. Use exactly this structure:
{
  "overallScore": <integer 0-100>,
  "grade": "<one of: A+, A, B+, B, C+, C, D, F>",
  "summary": "<2-3 sentence overall assessment of the candidate's performance>",
  "strengths": ["<specific strength 1>", "<specific strength 2>"],
  "areasToImprove": ["<area 1>", "<area 2>", "<area 3>"],
  "questionAnalysis": [
    {
      "questionId": <same id as the question>,
      "score": <integer 0-10>,
      "whatWasGood": "<what the candidate did well, or 'No answer was provided' if blank>",
      "whatToImprove": "<specific, actionable improvement advice>",
      "correctAnswer": "<ideal answer for this question in 2-4 sentences>",
      "feedback": "<1-2 sentence overall verdict for this answer>"
    }
  ]
}`;

  const [text, visualAnalysis] = await Promise.all([
    askAI(prompt, {
      max_tokens: replyTokens(1500 + 500 * questionsAndAnswers.length, prompt),
      temperature: 0.3,
    }),
    analyzeVideoFrames(videoFrames),
  ]);
  const evaluation = parseJson(text);

  // the AI sometimes leaves the allowed range, and the report could then not be saved
  const clamp = (value, max) => Math.min(max, Math.max(0, Math.round(Number(value)) || 0));
  evaluation.overallScore = clamp(evaluation.overallScore, 100);
  evaluation.questionAnalysis = (evaluation.questionAnalysis || []).map((qa) => ({
    ...qa,
    score: clamp(qa.score, 10),
  }));
  if (visualAnalysis) evaluation.visualAnalysis = visualAnalysis;

  res.json({ evaluation });
}));

export default router;
