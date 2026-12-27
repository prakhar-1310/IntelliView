import mongoose from "mongoose";
import { recordLiveInterview } from "../lib/activity.js";
import { isEmailConfigured, sendEmail } from "../lib/email.js";
import { invitationEmail } from "../lib/emailTemplates.js";
import { chatClient, deleteStreamResources, streamClient } from "../lib/stream.js";
import Problem from "../models/Problem.js";
import Session from "../models/Session.js";
import { visibleTo } from "./problemController.js";

const PERSON_FIELDS = "name email profileImage clerkId";
const EMAIL_PATTERN = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;
const CODE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const notFound = (res) => res.status(404).json({ message: "Session not found" });

const findSession = (id) => (mongoose.isValidObjectId(id) ? Session.findById(id) : null);

const addToChat = (session, user) =>
  chatClient.channel("messaging", session.callId).addMembers([user.clerkId]);

async function getUniqueSessionCode() {
  let code;
  do {
    code = Array.from({ length: 8 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
  } while (await Session.exists({ sessionCode: code }));
  return code;
}

async function closeSession(session) {
  await deleteStreamResources(session.callId);
  session.status = "completed";
  await session.save();
}

export async function createSession(req, res) {
  const { problemId } = req.body;
  const { _id: userId, clerkId } = req.user;

  const problem =
    mongoose.isValidObjectId(problemId) &&
    (await Problem.findOne({ _id: problemId, ...visibleTo(req.user) }));
  if (!problem) return res.status(400).json({ message: "Please choose a problem" });

  if (await Session.exists({ host: userId, status: "active" })) {
    return res.status(400).json({
      message: "You already have an active session. Please end it before creating a new one.",
    });
  }

  const callId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const session = await Session.create({
    problem: problem.title,
    problemId,
    difficulty: problem.difficulty.toLowerCase(),
    host: userId,
    callId,
    sessionCode: await getUniqueSessionCode(),
  });

  try {
    await streamClient.video.call("default", callId).getOrCreate({
      data: { created_by_id: clerkId, custom: { sessionId: session._id.toString() } },
    });
    await chatClient
      .channel("messaging", callId, {
        name: `${problem.title} Session`,
        created_by_id: clerkId,
        members: [clerkId],
      })
      .create();
  } catch (error) {
    // without this the host would be stuck with an active session that has no room
    await Session.deleteOne({ _id: session._id });
    await deleteStreamResources(callId);
    throw error;
  }

  res.status(201).json({ session });
}

export async function getActiveSessionCount(req, res) {
  res.json({ count: await Session.countDocuments({ status: "active" }) });
}

/** Sessions the user hosts or takes part in, so both can rejoin after closing the tab. */
export async function getMyActiveSessions(req, res) {
  const userId = req.user._id;
  const sessions = await Session.find({
    status: "active",
    $or: [{ host: userId }, { participant: userId }],
  })
    .populate("host", "name profileImage clerkId")
    .sort({ createdAt: -1 });

  res.json({ sessions });
}

export async function getMyRecentSessions(req, res) {
  const userId = req.user._id;
  const sessions = await Session.find({
    status: "completed",
    $or: [{ host: userId }, { participant: userId }],
  })
    .sort({ createdAt: -1 })
    .limit(20);

  res.json({ sessions });
}

export async function getSessionById(req, res) {
  const session = await findSession(req.params.id)
    ?.populate("host", PERSON_FIELDS)
    .populate("participant", PERSON_FIELDS)
    .populate("problemId");
  if (!session) return notFound(res);

  res.json({ session });
}

// Takes the participant seat in a single update, so two people can never both get it
async function joinAsParticipant(req, res, query, notFoundMessage) {
  const userId = req.user._id;

  const session = await Session.findOneAndUpdate(
    { ...query, status: "active", host: { $ne: userId }, participant: { $in: [null, userId] } },
    { $set: { participant: userId } },
    { returnDocument: "after" }
  );

  if (!session) {
    const existing = await Session.findOne(query);

    if (!existing) return res.status(404).json({ message: notFoundMessage });
    if (existing.status !== "active") {
      return res.status(400).json({ message: "Cannot join a completed session" });
    }
    if (existing.host.equals(userId)) {
      return res.status(400).json({ message: "Host cannot join their own session as participant" });
    }
    return res.status(409).json({ message: "Session is full" });
  }

  await addToChat(session, req.user);
  recordLiveInterview(session._id, [session.host, session.participant]);
  res.json({ session });
}

export const joinSession = (req, res) =>
  joinAsParticipant(req, res, { _id: req.params.id }, "Session not found");

export const joinSessionByCode = (req, res) =>
  joinAsParticipant(req, res, { sessionCode: req.params.code }, "Session not found. Invalid code.");

/** Sends the join link to a candidate. Body: { email }. */
export async function inviteToSession(req, res) {
  const session = await findSession(req.params.id)?.populate("problemId", "isPublic");
  if (!session) return notFound(res);

  if (!session.host.equals(req.user._id)) {
    return res.status(403).json({ message: "Only the host can invite someone" });
  }
  if (session.status !== "active") return res.status(400).json({ message: "The session has already ended" });
  if (session.participant) return res.status(409).json({ message: "Someone has already joined this session" });

  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }
  if (email.toLowerCase() === req.user.email.toLowerCase()) {
    return res.status(400).json({ message: "This is your own email address. Enter the candidate's." });
  }

  const failed = (reason) => {
    console.error("Invitation failed:", reason);
    res.status(503).json({ message: "The email could not be sent. Please share the room code instead." });
  };
  if (!isEmailConfigured) return failed("Resend is not set up");

  const invitation = invitationEmail({
    hostName: req.user.name,
    // users write the titles of private problems themselves, so these could carry any message to strangers
    problem: session.problemId?.isPublic ? session.problem : null,
    difficulty: session.difficulty,
    sessionId: session._id,
    sessionCode: session.sessionCode,
  });
  try {
    await sendEmail({ to: email, replyTo: req.user.email, ...invitation });
  } catch (error) {
    return failed(error.message);
  }
  res.json({ message: "Invitation sent" });
}

export async function leaveSession(req, res) {
  const session = await findSession(req.params.id);
  if (!session) return notFound(res);

  if (!session.participant?.equals(req.user._id)) {
    return res.status(403).json({ message: "You are not a participant in this session" });
  }

  session.participant = null;
  await session.save();

  await chatClient
    .channel("messaging", session.callId)
    .removeMembers([req.user.clerkId])
    .catch((error) => console.error("Error removing chat member:", error.message));

  res.json({ session });
}

export async function endSession(req, res) {
  const session = await findSession(req.params.id);
  if (!session) return notFound(res);

  if (!session.host.equals(req.user._id)) {
    return res.status(403).json({ message: "Only the host can end the session" });
  }
  if (session.status === "completed") {
    return res.status(400).json({ message: "Session is already completed" });
  }

  await closeSession(session);
  res.json({ session });
}

export async function getAdminActiveSessions(req, res) {
  const sessions = await Session.find({ status: "active" })
    .populate("host", PERSON_FIELDS)
    .populate("participant", PERSON_FIELDS)
    .sort({ createdAt: -1 });

  res.json({ sessions });
}

/** Finds an active session for an admin action, or sends the reason why not. */
async function findActiveSession(req, res) {
  const session = await findSession(req.params.id);
  if (session?.status === "active") return session;

  if (!session) notFound(res);
  else res.status(400).json({ message: "Session is already completed" });
  return null;
}

export async function cancelSessionAdmin(req, res) {
  const session = await findActiveSession(req, res);
  if (!session) return;

  await closeSession(session);
  res.json({ message: "Session cancelled by admin successfully" });
}

/** Lets an admin watch a session without taking the participant seat. */
export async function observeSessionAdmin(req, res) {
  const session = await findActiveSession(req, res);
  if (!session) return;

  await addToChat(session, req.user);
  res.json({ message: "Observing session" });
}