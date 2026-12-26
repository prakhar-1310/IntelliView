import { collection } from "./db.js";

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

const visitor = (request) => request.headers.get("x-real-ip") ?? "local";

/** Whether this visitor entered too many wrong passwords in the last 15 minutes. */
export async function isBlocked(request) {
  const attempts = await collection("loginAttempts");
  const entry = await attempts.findOne({ _id: visitor(request), expiresAt: { $gt: new Date() } });
  return (entry?.failures ?? 0) >= MAX_FAILURES;
}

export async function recordFailure(request) {
  const attempts = await collection("loginAttempts");
  // MongoDB deletes the entry once it has expired
  await attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await attempts.updateOne(
    { _id: visitor(request) },
    { $inc: { failures: 1 }, $set: { expiresAt: new Date(Date.now() + WINDOW_MS) } },
    { upsert: true }
  );
}

export async function clearFailures(request) {
  await (await collection("loginAttempts")).deleteOne({ _id: visitor(request) });
}
