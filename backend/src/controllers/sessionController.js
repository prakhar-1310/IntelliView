import mongoose from "mongoose";
import { chatClient, deleteStreamResources, streamClient } from "../lib/stream.js";
import Problem from "../models/Problem.js";
import Session from "../models/Session.js";
import { visibleTo } from "./problemController.js";

// Generate unique 8-character session code
function generateSessionCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Ensure session code is unique
async function getUniqueSessionCode() {
  let code = generateSessionCode();
  let existingCode = await Session.findOne({ sessionCode: code });
  
  while (existingCode) {
    code = generateSessionCode();
    existingCode = await Session.findOne({ sessionCode: code });
  }
  
  return code;
}

export async function createSession(req, res) {
  try {
    const { problemId } = req.body;
    const userId = req.user._id;
    const clerkId = req.user.clerkId;

    const chosenProblem =
      mongoose.isValidObjectId(problemId) &&
      (await Problem.findOne({ _id: problemId, ...visibleTo(req.user) }));
    if (!chosenProblem) {
      return res.status(400).json({ message: "Please choose a problem" });
    }
    const problem = chosenProblem.title;
    const difficulty = chosenProblem.difficulty.toLowerCase();

    // Check if user already has an active session as host
    const existingSession = await Session.findOne({ 
      host: userId, 
      status: "active" 
    });
    
    if (existingSession) {
      return res.status(400).json({ 
        message: "You already have an active session. Please end it before creating a new one." 
      });
    }

    // generate a unique call id for stream video
    const callId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const sessionCode = await getUniqueSessionCode();

    // create session in db
    const session = await Session.create({ problem, problemId, difficulty, host: userId, callId, sessionCode });

    try {
      // create stream video call
      await streamClient.video.call("default", callId).getOrCreate({
        data: {
          created_by_id: clerkId,
          custom: { problem, difficulty, sessionId: session._id.toString() },
        },
      });

      // chat messaging
      const channel = chatClient.channel("messaging", callId, {
        name: `${problem} Session`,
        created_by_id: clerkId,
        members: [clerkId],
      });

      await channel.create();
    } catch (streamError) {
      // without this the host would be stuck with an active session that has no room
      await Session.deleteOne({ _id: session._id });
      await deleteStreamResources(callId);
      throw streamError;
    }

    res.status(201).json({ session });
  } catch (error) {
    console.log("Error in createSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getActiveSessions(_, res) {
  try {
    // Return only the count of active sessions, not the full list
    const count = await Session.countDocuments({ status: "active" });

    res.status(200).json({ count, sessions: [] });
  } catch (error) {
    console.log("Error in getActiveSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getMyActiveSessions(req, res) {
  try {
    const userId = req.user._id;

    // sessions the user hosts or takes part in, so both can rejoin after closing the tab
    const sessions = await Session.find({
      status: "active",
      $or: [{ host: userId }, { participant: userId }],
    })
      .populate("host", "name profileImage clerkId")
      .populate("participant", "name profileImage email clerkId")
      .sort({ createdAt: -1 });

    res.status(200).json({ sessions });
  } catch (error) {
    console.log("Error in getMyActiveSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getMyRecentSessions(req, res) {
  try {
    const userId = req.user._id;

    // get sessions where user is either host or participant
    const sessions = await Session.find({
      status: "completed",
      $or: [{ host: userId }, { participant: userId }],
    })
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({ sessions });
  } catch (error) {
    console.log("Error in getMyRecentSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getSessionById(req, res) {
  try {
    const { id } = req.params;

    const session =
      mongoose.isValidObjectId(id) &&
      (await Session.findById(id)
        .populate("host", "name email profileImage clerkId")
        .populate("participant", "name email profileImage clerkId")
        .populate("problemId"));

    if (!session) return res.status(404).json({ message: "Session not found" });

    res.status(200).json({ session });
  } catch (error) {
    console.log("Error in getSessionById controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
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

  const channel = chatClient.channel("messaging", session.callId);
  await channel.addMembers([req.user.clerkId]);

  res.status(200).json({ session });
}

export async function joinSession(req, res) {
  try {
    await joinAsParticipant(req, res, { _id: req.params.id }, "Session not found");
  } catch (error) {
    console.log("Error in joinSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function joinSessionByCode(req, res) {
  try {
    await joinAsParticipant(req, res, { sessionCode: req.params.code }, "Session not found. Invalid code.");
  } catch (error) {
    console.log("Error in joinSessionByCode controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function leaveSession(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const session = await Session.findById(id);
    if (!session) return res.status(404).json({ message: "Session not found" });

    // Only allow participant to leave, not the host
    if (!session.participant || session.participant.toString() !== userId.toString()) {
      return res.status(403).json({ message: "You are not a participant in this session" });
    }

    // Remove participant from session
    session.participant = null;
    await session.save();

    // Remove from chat channel
    try {
      const channel = chatClient.channel("messaging", session.callId);
      await channel.removeMembers([req.user.clerkId]);
    } catch (err) {
      // Ignore chat removal errors
    }

    res.status(200).json({ session, message: "Left session successfully" });
  } catch (error) {
    console.log("Error in leaveSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function endSession(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const session = await Session.findById(id);

    if (!session) return res.status(404).json({ message: "Session not found" });

    // check if user is the host
    if (session.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only the host can end the session" });
    }

    // check if session is already completed
    if (session.status === "completed") {
      return res.status(400).json({ message: "Session is already completed" });
    }

    await deleteStreamResources(session.callId);

    session.status = "completed";
    await session.save();

    res.status(200).json({ session, message: "Session ended successfully" });
  } catch (error) {
    console.log("Error in endSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getAdminActiveSessions(req, res) {
  try {
    const sessions = await Session.find({ status: "active" })
      .populate("host", "name email profileImage clerkId")
      .populate("participant", "name email profileImage clerkId")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: sessions.length, sessions });
  } catch (error) {
    console.log("Error in getAdminActiveSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function cancelSessionAdmin(req, res) {
  try {
    const { id } = req.params;

    const session = await Session.findById(id)
      .populate("host", "name email profileImage clerkId")
      .populate("participant", "name email profileImage clerkId");

    if (!session) return res.status(404).json({ message: "Session not found" });

    if (session.status === "completed") {
      return res.status(400).json({ message: "Session is already completed" });
    }

    await deleteStreamResources(session.callId);

    session.status = "completed";
    await session.save();

    res.status(200).json({ session, message: "Session cancelled by admin successfully" });
  } catch (error) {
    console.log("Error in cancelSessionAdmin controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

// Lets an admin watch a session without taking the participant seat
export async function observeSessionAdmin(req, res) {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) return res.status(404).json({ message: "Session not found" });
    if (session.status !== "active") {
      return res.status(400).json({ message: "Session is already completed" });
    }

    const channel = chatClient.channel("messaging", session.callId);
    await channel.addMembers([req.user.clerkId]);

    res.status(200).json({ message: "Observing session" });
  } catch (error) {
    console.log("Error in observeSessionAdmin controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}