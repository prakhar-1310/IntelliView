import { StreamChat } from "stream-chat";
import { StreamClient } from "@stream-io/node-sdk";
import { ENV } from "./env.js";

const { STREAM_API_KEY, STREAM_API_SECRET } = ENV;

if (!STREAM_API_KEY || !STREAM_API_SECRET) {
  console.error("STREAM_API_KEY or STREAM_API_SECRET is missing");
}

export const chatClient = StreamChat.getInstance(STREAM_API_KEY, STREAM_API_SECRET);
export const streamClient = new StreamClient(STREAM_API_KEY, STREAM_API_SECRET); // video calls

/** For steps that must not stop the rest when Stream has a problem: logs the error and goes on. */
async function attempt(description, step) {
  try {
    await step();
  } catch (error) {
    console.error(`Stream could not ${description}:`, error.message);
  }
}

export const upsertStreamUser = (user) => attempt("save the user", () => chatClient.upsertUser(user));

export const deleteStreamUser = (userId) => attempt("delete the user", () => chatClient.deleteUser(userId));

/** Deletes a session's video call and chat. A session can be closed even if these are missing. */
export async function deleteStreamResources(callId) {
  await attempt("delete the call", () => streamClient.video.call("default", callId).delete({ hard: true }));
  await attempt("delete the chat", () => chatClient.channel("messaging", callId).delete());
}
