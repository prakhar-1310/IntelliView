// Runs user code on Wandbox, so it never executes on our own server.
// Free and needs no key, but a run often takes 5-25 seconds.

const WANDBOX_API = "https://wandbox.org/api";
const LIST_TIMEOUT_MS = 10_000;
const RUN_TIMEOUT_MS = 45_000;
const COMPILER_CACHE_MS = 60 * 60 * 1000;

// Wandbox replaces patch versions over time, so look up the current name of each release
const COMPILERS = {
  python: { language: "Python", name: /^cpython-3\.12\./ },
  java: { language: "Java", name: /^openjdk-jdk-21/ },
  cpp: { language: "C++", name: /^gcc-13\./ },
};

export class RunnerUnavailableError extends Error {}

// fetch only says "fetch failed"; the real reason (DNS, TLS, refused) is in error.cause
const describeError = (error) =>
  [error.message, error.cause?.code || error.cause?.message].filter(Boolean).join(" - ");

export const isSupportedLanguage = (language) => Object.hasOwn(COMPILERS, language);

// Wandbox saves the program as prog.java, where a public class does not compile, so drop
// "public". If the entry point is not in Main, add a Main that calls it (on the last line,
// so line numbers hold). Returns null when there is nothing to run.
function prepareJavaSource(code) {
  const withoutPublic = code.replace(/^([ \t]*)public\s+((?:final\s+)?class\s)/gm, "$1$2");
  if (/\bclass\s+Main\b/.test(code)) return withoutPublic;

  const match = code.match(/^[ \t]*public\s+(?:final\s+)?class\s+([A-Za-z_$][\w$]*)/m);
  if (!match || !/\bstatic\s+void\s+main\s*\(/.test(code)) return null;

  return `${withoutPublic} class Main { public static void main(String[] args) throws Exception { ${match[1]}.main(args); } }`;
}

let compilerCache = { list: null, expires: 0 };

async function findCompiler(language) {
  if (!compilerCache.list || Date.now() > compilerCache.expires) {
    try {
      const response = await fetch(`${WANDBOX_API}/list.json`, {
        signal: AbortSignal.timeout(LIST_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const list = await response.json();
      compilerCache = { list, expires: Date.now() + COMPILER_CACHE_MS };
    } catch (error) {
      throw new RunnerUnavailableError(`Wandbox compiler list failed: ${describeError(error)}`);
    }
  }

  // C and C++ compilers share names like "gcc-13.2.0", so the language has to match too
  const wanted = COMPILERS[language];
  const compiler = compilerCache.list.find(
    (c) => c.language === wanted.language && wanted.name.test(c.name)
  );
  if (!compiler) throw new RunnerUnavailableError(`Wandbox has no compiler for ${language}`);
  return compiler.name;
}

/** @returns {Promise<{success: boolean, output: string, error: string}>} */
export async function runCode(language, code) {
  let source = code;
  if (language === "java") {
    source = prepareJavaSource(code);
    if (source === null) {
      return {
        success: false,
        output: "",
        error: "Java programs need a class named Main with a public static void main(String[] args) method.",
      };
    }
  }

  const compiler = await findCompiler(language);

  let result;
  try {
    const response = await fetch(`${WANDBOX_API}/compile.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ compiler, code: source }),
      signal: AbortSignal.timeout(RUN_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    result = await response.json();
  } catch (error) {
    if (error.name === "TimeoutError") {
      return {
        success: false,
        output: "",
        error: `No result after ${RUN_TIMEOUT_MS / 1000} seconds. Your code may have an infinite loop, or the code runner is busy.`,
      };
    }
    throw new RunnerUnavailableError(`Wandbox failed: ${describeError(error)}`);
  }

  const output = result.program_output || "";
  const programError = result.program_error || "";
  if (result.status === "0" && !result.signal) return { success: true, output, error: programError };

  return {
    success: false,
    output,
    error: programError || result.compiler_error || result.signal || "Execution failed",
  };
}
