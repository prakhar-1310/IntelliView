// Adds the interviews from before activities were recorded: npm run activity:import
// Safe to run again, because each interview is only counted once.
import mongoose from "mongoose";
import { saveActivity } from "../src/lib/activity.js";
import { connectDB } from "../src/lib/db.js";
import MockInterview from "../src/models/MockInterview.js";
import Session from "../src/models/Session.js";

await connectDB();

const interviews = await MockInterview.find({}, "user createdAt");
for (const { _id, user, createdAt } of interviews) {
  await saveActivity({ id: `mock:${_id}`, user, type: "mock_interview", at: createdAt });
}

const sessions = await Session.find({ participant: { $ne: null } }, "host participant createdAt");
for (const { _id, host, participant, createdAt } of sessions) {
  for (const user of [host, participant]) {
    await saveActivity({ id: `live:${_id}:${user}`, user, type: "live_interview", at: createdAt });
  }
}

console.log(`Imported ${interviews.length} mock interviews and ${sessions.length} live interviews.`);
await mongoose.disconnect();
