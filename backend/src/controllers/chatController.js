import { chatClient } from "../lib/stream.js";

const TOKEN_LIFETIME_SECONDS = 60 * 60; // the browser asks for a new one when it runs out

export async function getStreamToken(req, res) {
  try {
    // use clerkId for Stream (not mongodb _id)=> it should match the id we have in the stream dashboard
    const token = chatClient.createToken(
      req.user.clerkId,
      Math.floor(Date.now() / 1000) + TOKEN_LIFETIME_SECONDS
    );

    res.status(200).json({
      token,
      userId: req.user.clerkId,
      userName: req.user.name,
      userImage: req.user.profileImage,
    });
  } catch (error) {
    console.log("Error in getStreamToken controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}