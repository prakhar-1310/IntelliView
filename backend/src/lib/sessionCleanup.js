import Session from "../models/Session.js";
import { deleteStreamResources } from "./stream.js";

const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const CHECK_EVERY_MS = 60 * 60 * 1000;

/** Closes rooms nobody ended, e.g. because the host just closed the browser. */
export async function closeExpiredSessions() {
  const expired = await Session.find({
    status: "active",
    createdAt: { $lt: new Date(Date.now() - MAX_AGE_MS) },
  });

  for (const session of expired) {
    await deleteStreamResources(session.callId);
    await Session.updateOne({ _id: session._id }, { status: "completed" });
  }
  return expired.length;
}

export function startSessionCleanup() {
  const run = () =>
    closeExpiredSessions()
      .then((count) => count && console.log(`Closed ${count} expired session(s)`))
      .catch((error) => console.error("Session cleanup failed:", error.message));

  run();
  setInterval(run, CHECK_EVERY_MS).unref();
}
