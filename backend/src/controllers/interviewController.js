import { recordMockInterview } from "../lib/activity.js";
import { sendEmail } from "../lib/email.js";
import { reportEmail } from "../lib/emailTemplates.js";
import MockInterview from "../models/MockInterview.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_REPORT_EMAILS_PER_DAY = 5; // the free plan has 100 a day, for all users together

async function emailReport(user, interview) {
  const today = await MockInterview.countDocuments({
    user: user._id,
    createdAt: { $gte: new Date(Date.now() - DAY_MS) },
  });
  if (today > MAX_REPORT_EMAILS_PER_DAY) return;

  await sendEmail({ to: user.email, ...reportEmail({ name: user.name, interview }) }, `report/${interview._id}`);
}

export const saveInterviewReport = async (req, res) => {
  const { topic, topicLabel, difficulty, questionCount, questions = [], answers = [], report, durationMinutes } =
    req.body;

  if (!report || !topic || !difficulty) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  // Merge question + answer + analysis into one enriched array
  const questionAnalysis = (report.questionAnalysis || []).map((qa, i) => ({
    questionId: qa.questionId ?? i + 1,
    question: questions[i]?.question || "",
    candidateAnswer: answers[i] || "",
    idealAnswer: questions[i]?.idealAnswer || "",
    score: qa.score ?? 0,
    feedback: qa.feedback || "",
    whatWasGood: qa.whatWasGood || "",
    whatToImprove: qa.whatToImprove || "",
    correctAnswer: qa.correctAnswer || questions[i]?.idealAnswer || "",
  }));

  const interview = await MockInterview.create({
    user: req.user._id,
    topic,
    topicLabel,
    difficulty,
    questionCount,
    questions,
    answers,
    overallScore: report.overallScore,
    grade: report.grade,
    summary: report.summary,
    strengths: report.strengths,
    areasToImprove: report.areasToImprove,
    questionAnalysis,
    visualAnalysis: report.visualAnalysis,
    durationMinutes,
  });

  recordMockInterview(interview);
  // not awaited: the report is saved, whether or not the email arrives
  emailReport(req.user, interview).catch((error) => console.error("Report email failed:", error.message));

  res.status(201).json({ interviewId: interview._id });
};

export const getInterviewHistory = async (req, res) => {
  const interviews = await MockInterview.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .select("topicLabel difficulty overallScore grade createdAt");

  res.json({ interviews });
};

export const getInterviewById = async (req, res) => {
  const interview = await MockInterview.findOne({ _id: req.params.id, user: req.user._id });
  if (!interview) return res.status(404).json({ message: "Interview not found" });

  res.json({ interview });
};
