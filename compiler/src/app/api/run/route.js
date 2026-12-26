import { fail, respondWithRun } from "../../../lib/api.js";
import { findKey } from "../../../lib/keys.js";

export const maxDuration = 60;

/** Runs code for a program that has a key. Body: { language, code }. */
export async function POST(request) {
  const key = await findKey(request);
  if (!key) return fail(401, "Missing or wrong key");

  return respondWithRun(request, key);
}
