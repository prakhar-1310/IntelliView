// Makes program output comparable: ignores line endings, blank lines and list spacing
const normalizeOutput = (output) =>
  output
    .trim()
    .split("\n")
    .map((line) =>
      line
        .trim()
        // remove spaces after [ and before ]
        .replace(/\[\s+/g, "[")
        .replace(/\s+\]/g, "]")
        // remove spaces around commas
        .replace(/\s*,\s*/g, ",")
    )
    .filter((line) => line.length > 0)
    .join("\n");

/** Whether a program solved the problem: it ran, and printed what the problem expects in that language. */
export const isSolution = ({ success, output }, problem, language) => {
  const expected = problem?.expectedOutput?.[language];
  return Boolean(success && expected) && normalizeOutput(output) === normalizeOutput(expected);
};
