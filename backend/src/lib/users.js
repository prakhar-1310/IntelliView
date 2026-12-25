import { clerkClient } from "@clerk/express";
import User from "../models/User.js";
import { upsertStreamUser } from "./stream.js";

const isDuplicate = (error) => error.code === 11000;

/** Creates or updates a user from their Clerk profile. Safe to run twice, or twice at once. */
export async function saveUser({ clerkId, email, emailVerified, firstName, lastName, profileImage }) {
  const details = {
    clerkId,
    email,
    name: `${firstName || ""} ${lastName || ""}`.trim() || email?.split("@")[0] || "User",
    profileImage,
  };
  const save = (filter, options) =>
    User.findOneAndUpdate(filter, { $set: details }, { returnDocument: "after", runValidators: true, ...options });

  let user;
  try {
    user = await save({ clerkId }, { upsert: true });
  } catch (error) {
    if (!isDuplicate(error)) throw error;

    // Either another request just created this user, or the same person has a new Clerk account
    // (for example after moving to Clerk's production keys). Keep their data in both cases.
    user = await User.findOne({ clerkId });
    if (!user && emailVerified) user = await save({ email });
    if (!user) throw error;
  }

  await upsertStreamUser({ id: clerkId, name: user.name, image: user.profileImage });
  return user;
}

/** For a signed-in user we have no record of, because the sign-up event was late or lost. */
export async function createUserFromClerk(clerkId) {
  const profile = await clerkClient.users.getUser(clerkId);
  const email = profile.primaryEmailAddress ?? profile.emailAddresses[0];

  return saveUser({
    clerkId,
    email: email?.emailAddress,
    emailVerified: email?.verification?.status === "verified",
    firstName: profile.firstName,
    lastName: profile.lastName,
    profileImage: profile.imageUrl,
  });
}
