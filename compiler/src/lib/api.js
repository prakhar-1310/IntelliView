import { getInstalled } from "./installed.js";
import { countKeyUse } from "./keys.js";
import { runCode, RunnerUnavailableError } from "./runner.js";
import { isLoggedIn } from "./session.js";
import { countRun } from "./usage.js";

const MAX_SOURCE_BYTES = 50_000;

export const fail = (status, error) => Response.json({ error }, { status });

/** Wraps an admin endpoint: refuses visitors who are not logged in, and reports errors. */
export const adminOnly = (handler) => async (request, context) => {
  if (!(await isLoggedIn())) return fail(401, "Please log in");
  try {
    return await handler(request, context);
  } catch (error) {
    console.error(error);
    return fail(500, error.message); // only the admin sees this
  }
};

/** Counts a run. A problem with counting must not stop the run itself. */
const count = (key) =>
  Promise.all([countRun(), key && countKeyUse(key._id)]).catch((error) => console.error("Could not count:", error));

/** Checks the submitted code, runs it and answers with the result. `key` is the key that was used, if any. */
export async function respondWithRun(request, key) {
  const { language, code } = await request.json().catch(() => ({}));

  if (typeof code !== "string" || !code.trim()) return fail(400, "No code provided");
  if (code.includes("\0")) return fail(400, "The code contains an invalid character");
  if (Buffer.byteLength(code) > MAX_SOURCE_BYTES) return fail(413, "Code is too long to run");

  const installed = await getInstalled();
  if (!installed) return fail(503, "No language is installed yet");
  const definition = installed.languages.find(({ id }) => id === language);
  if (!definition) {
    return fail(400, `Unsupported language. Use one of: ${installed.languages.map(({ id }) => id).join(", ")}`);
  }

  try {
    const [result] = await Promise.all([runCode(installed.snapshotId, definition, code), count(key)]);
    return Response.json(result);
  } catch (error) {
    if (error instanceof RunnerUnavailableError) return fail(503, error.message);
    throw error;
  }
}
