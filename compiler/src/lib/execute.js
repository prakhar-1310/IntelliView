const COMPILE_SECONDS = 20;
const RUN_SECONDS = 10;
export const MAX_SECONDS = COMPILE_SECONDS + RUN_SECONDS + 5; // the script enforces the two above itself
const MAX_OUTPUT_BYTES = 64 * 1024;
const MAX_ERROR_BYTES = 16 * 1024;
const MAX_FILE_KB = 1024;
const MAX_MEMORY_KB = 1.5 * 1024 * 1024;

const COMPILE_FAILED = 201;
const COMPILE_TIMEOUT = 202;

// Runs inside the sandbox. The code is only ever saved to a file, never read as a command.
const RUN_SCRIPT = `
file=$1 compile=$2 run=$3 limit_memory=$4 code=$5
export LANG=C.UTF-8
cd "$(mktemp -d)" || exit 1
printf %s "$code" > "$file"

if [ -n "$compile" ]; then
  timeout -k 1 ${COMPILE_SECONDS} bash -c "$compile" < /dev/null > compiler.log 2>&1
  status=$?
  if [ $status != 0 ]; then
    head -c ${MAX_ERROR_BYTES} compiler.log >&2
    { [ $status = 124 ] || [ $status = 137 ]; } && exit ${COMPILE_TIMEOUT}
    exit ${COMPILE_FAILED}
  fi
fi

# stops programs that start endless copies of themselves
ulimit -u 512
[ -z "$limit_memory" ] || ulimit -v ${MAX_MEMORY_KB}

# a program that prints without end is stopped here, long before the time limit
ulimit -f ${MAX_FILE_KB}

timeout -k 1 ${RUN_SECONDS} bash -c "$run" < /dev/null > stdout.log 2> stderr.log
status=$?
kill -9 -1 2> /dev/null # whatever the program left running in the background

head -c ${MAX_OUTPUT_BYTES} stdout.log
head -c ${MAX_ERROR_BYTES} stderr.log >&2
exit $status
`;

export const USED_TOO_MUCH = "The program was stopped because it used too much time or memory";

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
 * Compiles and runs code of a language from the catalog in a running sandbox.
 * @returns {Promise<{success: boolean, output: string, error: string}>}
 */
export async function execute(sandbox, language, code) {
  const { file, compile = "", run, limitMemory } = language;
  const command = await sandbox.runCommand({
    cmd: "bash",
    args: ["-c", RUN_SCRIPT, "run", file, compile, run, limitMemory ? "yes" : "", code],
    signal: AbortSignal.timeout(MAX_SECONDS * 1000),
  });
  const [output, stderr] = await Promise.all([command.stdout(), command.stderr()]);
  return toResult(command.exitCode, output, stderr);
}
