import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  // The ID of the event. Kafka may deliver an event twice, but the same ID can only be saved once
  _id: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["code_run", "live_interview", "mock_interview"], required: true },
  at: { type: Date, required: true },

  // only for code runs
  problem: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" },
  language: { type: String },
  isAccepted: { type: Boolean },

  // MongoDB deletes the entry at this time. Solved problems are kept forever
  expiresAt: { type: Date },
});

activitySchema.index({ user: 1, at: 1 });
activitySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
