import { StreamChat } from "stream-chat";
import { StreamClient } from "@stream-io/node-sdk";
import { ENV } from "./env.js";

const apiKey = ENV.STREAM_API_KEY;
const apiSecret = ENV.STREAM_API_SECRET;

if (!apiKey || !apiSecret) {
  console.error("STREAM_API_KEY or STREAM_API_SECRET is missing");
}

export const chatClient = StreamChat.getInstance(apiKey, apiSecret); // will be used for chat features
export const streamClient = new StreamClient(apiKey, apiSecret); // will be used for video calls

export const upsertStreamUser = async (userData) => { // upset means create as well as update
  try {
    await chatClient.upsertUser(userData);
  } catch (error) {
    console.error("Error upserting Stream user:", error);
  }
};

export const deleteStreamUser = async (userId) => {
  try {
    await chatClient.deleteUser(userId);
    console.log("Stream user deleted successfully:", userId);
  } catch (error) {
    console.error("Error deleting the Stream user:", error);
  }
};

// Deletes the video call and chat channel. Stream errors are logged, not thrown, because
// a missing call or channel must never stop a session from being closed.
export async function deleteStreamResources(callId) {
  try {
    await streamClient.video.call("default", callId).delete({ hard: true });
  } catch (err) {
    console.log("Error deleting Stream call:", err.message);
  }

  try {
    await chatClient.channel("messaging", callId).delete();
  } catch (err) {
    console.log("Error deleting Stream channel:", err.message);
  }
}
