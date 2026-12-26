import { ENV } from "./env.js";

// Runs user code on our own compiler service (see /compiler), so it never executes on this server.
const LANGUAGES = ["python", "java", "cpp"];
const TIMEOUT_MS = 50_000; // longer than the service's own limits for compiling and running

export class RunnerUnavailableError extends Error {}

export const isSupportedLanguage = (language) => LANGUAGES.includes(language);

// fetch only says "fetch failed"; the real reason (DNS, TLS, refused) is in error.cause
const describeError = (error) =>
  [error.message, error.cause?.code || error.cause?.message].filter(Boolean).join(" - ");

/** @returns {Promise<{success: boolean, output: string, error: string}>} */
export async function runCode(language, code) {
  if (!ENV.COMPILER_URL || !ENV.COMPILER_API_KEY) {
    throw new RunnerUnavailableError("COMPILER_URL or COMPILER_API_KEY is not set");
  }

  let response;
  let data;
  try {
    response = await fetch(new URL("/api/run", ENV.COMPILER_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${ENV.COMPILER_API_KEY}` },
      body: JSON.stringify({ language, code }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    data = await response.json();
  } catch (error) {
    throw new RunnerUnavailableError(`Compiler service failed: ${describeError(error)}`);
  }

  if (!response.ok) {
    throw new RunnerUnavailableError(`Compiler service answered ${response.status}: ${data.error}`);
  }
  return data;
}
