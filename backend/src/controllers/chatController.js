import { chatClient } from "../lib/stream.js";

const TOKEN_LIFETIME_SECONDS = 60 * 60; // the browser asks for a new one when it runs out

export function getStreamToken(req, res) {
  const { clerkId, name, profileImage } = req.user;
  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_LIFETIME_SECONDS;

  // Stream users are identified by their Clerk ID, not the MongoDB _id
  res.json({
    token: chatClient.createToken(clerkId, expiresAt),
    userId: clerkId,
    userName: name,
    userImage: profileImage,
  });
}
