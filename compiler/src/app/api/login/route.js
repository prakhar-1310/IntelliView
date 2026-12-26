import { fail } from "../../../lib/api.js";
import { clearFailures, isBlocked, recordFailure } from "../../../lib/loginLimit.js";
import { isCorrectPassword, isPasswordConfigured, startSession } from "../../../lib/session.js";

export async function POST(request) {
  if (!isPasswordConfigured()) {
    return fail(500, "Set ADMIN_PASSWORD (at least 12 characters) in the project settings first");
  }
  if (await isBlocked(request)) return fail(429, "Too many wrong passwords. Please try again in 15 minutes.");

  const { password } = await request.json().catch(() => ({}));
  if (!isCorrectPassword(password ?? "")) {
    await recordFailure(request);
    return fail(401, "Wrong password");
  }

  await clearFailures(request);
  await startSession();
  return Response.json({ ok: true });
}
