import { after } from "next/server";
import { APIError, Sandbox } from "@vercel/sandbox";
import { execute, MAX_SECONDS, USED_TOO_MUCH } from "./execute.js";
import { prepareJavaSource } from "./java.js";

/** The code could not be run, and it is not the code's fault. The message is safe to show. */
export class RunnerUnavailableError extends Error {}

function describeFailure(error) {
  const status = error instanceof APIError ? error.response.status : null;
  if (status === 402) return "The monthly limit of free runs is used up";
  if (status === 429) return "Too many programs are running right now";
  return "The sandbox could not be started";
}

/**
 * Compiles and runs code in a fresh sandbox without internet access.
 * @param {string} snapshotId the copy of the sandbox in which the language is installed
 * @param {object} language an entry of the catalog
 * @returns {Promise<{success: boolean, output: string, error: string}>}
 */
export async function runCode(snapshotId, language, code) {
  const source = language.id === "java" ? prepareJavaSource(code) : code;
  if (source === null) {
    return { success: false, output: "", error: "Java programs need a public static void main(String[] args) method." };
  }

  let sandbox;
  try {
    sandbox = await Sandbox.create({
      source: { type: "snapshot", snapshotId },
      resources: { vcpus: 1 },
      networkPolicy: "deny-all",
      persistent: false,
      timeout: (MAX_SECONDS + 5) * 1000,
    });
    return await execute(sandbox, language, source);
  } catch (error) {
    // the program took its whole sandbox down with it
    if (error.name === "TimeoutError" || (error instanceof APIError && error.response.status === 410)) {
      return { success: false, output: "", error: USED_TOO_MUCH };
    }
    console.error("Sandbox error:", error);
    throw new RunnerUnavailableError(describeFailure(error));
  } finally {
    // after answering, because nobody needs to wait for this
    if (sandbox) {
      after(() => sandbox.stop().catch((error) => console.error("Could not stop the sandbox:", error.message)));
    }
  }
}
