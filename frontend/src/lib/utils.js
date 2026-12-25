// Makes program output comparable: ignores line endings, blank lines and list spacing
export const normalizeOutput = (output = "") =>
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

export const getDifficultyBadgeClass = (difficulty) => {
  switch (difficulty?.toLowerCase()) {
    case "easy":
      return "bg-green-500 text-white";
    case "medium":
      return "bg-yellow-500 text-white";
    case "hard":
      return "bg-red-500 text-white";
    default:
      return "bg-gray-300 text-gray-900";
  }
};