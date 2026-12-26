import { after } from "next/server";
import { APIError, Sandbox } from "@vercel/sandbox";
import { getCompilers } from "./compilers.js";
import { prepareJavaSource } from "./java.js";

export const LANGUAGES = ["python", "java", "cpp"];

const COMPILE_SECONDS = 20;
const RUN_SECONDS = 10;
const MAX_SECONDS = COMPILE_SECONDS + RUN_SECONDS + 5; // the script enforces the two above itself
const MAX_OUTPUT_BYTES = 64 * 1024;
const MAX_ERROR_BYTES = 16 * 1024;
const MAX_FILE_KB = 1024;
const MAX_MEMORY_KB = 1.5 * 1024 * 1024;

const COMPILE_FAILED = 201;
const COMPILE_TIMEOUT = 202;

// Runs inside the sandbox. $1 is the language, $2 the source code.
const RUN_SCRIPT = `
cd "$(mktemp -d)" || exit 1

compile() {
  timeout -k 1 ${COMPILE_SECONDS} "$@" > compiler.log 2>&1
  local code=$?
  [ $code = 0 ] && return
  head -c ${MAX_ERROR_BYTES} compiler.log >&2
  { [ $code = 124 ] || [ $code = 137 ]; } && exit ${COMPILE_TIMEOUT}
  exit ${COMPILE_FAILED}
}

case "$1" in
  python)
    printf %s "$2" > main.py
    run=(python3 main.py) ;;
  java)
    printf %s "$2" > Main.java
    compile javac -J-XX:TieredStopAtLevel=1 -J-XX:+UseSerialGC -proc:none -encoding UTF-8 Main.java
    run=(java -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -Xmx1g -Dstdout.encoding=UTF-8 Main) ;;
  cpp)
    printf %s "$2" > main.cpp
    compile g++ -std=c++20 -include /opt/pch/all.h -o main main.cpp
    run=(./main) ;;
esac

# stops programs that start endless copies of themselves
ulimit -u 512
# Java limits its own memory (-Xmx) and reserves far more than it uses
[ "$1" = java ] || ulimit -v ${MAX_MEMORY_KB}

# a program that prints without end is stopped here, long before the time limit
ulimit -f ${MAX_FILE_KB}

timeout -k 1 ${RUN_SECONDS} "\${run[@]}" < /dev/null > stdout.log 2> stderr.log
code=$?
kill -9 -1 2> /dev/null # whatever the program left running in the background

head -c ${MAX_OUTPUT_BYTES} stdout.log
head -c ${MAX_ERROR_BYTES} stderr.log >&2
exit $code
`;

const USED_TOO_MUCH = "The program was stopped because it used too much time or memory";

// what the shell reports for programs that were stopped
const EXIT_REASONS = {
  124: `Time limit exceeded: the program ran for more than ${RUN_SECONDS} seconds`,
  134: "The program stopped itself (aborted)",
  136: "Arithmetic error, for example a division by zero",
  137: USED_TOO_MUCH,
  139: "Segmentation fault: the program used memory it is not allowed to",
  153: "The program printed or saved too much",
  [COMPILE_TIMEOUT]: `The code took more than ${COMPILE_SECONDS} seconds to compile`,
};

/** The code could not be run, and it is not the code's fault. The message is safe to show. */
export class RunnerUnavailableError extends Error {}

function describeFailure(error) {
  const status = error instanceof APIError ? error.response.status : null;
  if (status === 402) return "The monthly limit of free runs is used up";
  if (status === 429) return "Too many programs are running right now";
  return "The sandbox could not be started";
}

function toResult(exitCode, output, stderr) {
  if (Buffer.byteLength(output) >= MAX_OUTPUT_BYTES) {
    return { success: false, output, error: `Too much output: only the first ${MAX_OUTPUT_BYTES / 1024} KB are shown` };
  }
  if (exitCode === 0) return { success: true, output, error: "" };

  const reason = EXIT_REASONS[exitCode];
  const error = [stderr.trim(), reason].filter(Boolean).join("\n") || `The program ended with exit code ${exitCode}`;
  return { success: false, output, error };
}

/**
 * Compiles and runs code in a fresh sandbox without internet access.
 * @returns {Promise<{success: boolean, output: string, error: string}>}
 */
export async function runCode(language, code) {
  const source = language === "java" ? prepareJavaSource(code) : code;
  if (source === null) {
    return { success: false, output: "", error: "Java programs need a public static void main(String[] args) method." };
  }

  const compilers = await getCompilers();
  if (!compilers) throw new RunnerUnavailableError("The compilers are not installed yet");

  let sandbox;
  try {
    sandbox = await Sandbox.create({
      source: { type: "snapshot", snapshotId: compilers.snapshotId },
      resources: { vcpus: 1 },
      networkPolicy: "deny-all",
      persistent: false,
      timeout: (MAX_SECONDS + 5) * 1000,
    });

    const command = await sandbox.runCommand({
      cmd: "bash",
      args: ["-c", RUN_SCRIPT, "run", language, source],
      signal: AbortSignal.timeout(MAX_SECONDS * 1000),
    });
    const [output, stderr] = await Promise.all([command.stdout(), command.stderr()]);
    return toResult(command.exitCode, output, stderr);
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
