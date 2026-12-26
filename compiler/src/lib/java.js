const TYPE = "(?:class|interface|enum|record)";
const PUBLIC_TYPE = new RegExp(`^([ \\t]*)public\\s+((?:final\\s+|abstract\\s+)?${TYPE}\\s)`, "gm");

// comments, text blocks, strings and characters, whose content must not be mistaken for code
const NOT_CODE = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g;
const LANDMARKS = /[{}]|\bclass\s+([A-Za-z_$][\w$]*)|\bvoid\s+main\s*\(/g;

/** The outermost class that contains the main method, or null. */
function findStartClass(code) {
  let depth = 0;
  let outerClass = null;

  for (const [text, className] of code.replace(NOT_CODE, " ").matchAll(LANDMARKS)) {
    if (text === "{") depth++;
    else if (text === "}") depth--;
    else if (!className && depth === 1) return outerClass; // main, directly inside that class
    else if (className && depth === 0) outerClass = className;
  }
  return null;
}

/**
 * The code is saved as Main.java and class Main is run. So drop "public" from the classes, and
 * if the program starts in another class, add a Main that calls it (on the last line, so that
 * line numbers in errors stay right). Returns null when there is nothing to run.
 */
export function prepareJavaSource(code) {
  const source = code.replace(PUBLIC_TYPE, "$1$2");
  if (/\bclass\s+Main\b/.test(code)) return source;

  const startClass = findStartClass(code);
  if (!startClass) return null;
  return `${source} class Main { public static void main(String[] args) throws Exception { ${startClass}.main(args); } }`;
}
