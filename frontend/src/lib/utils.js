export const getDifficultyBadgeClass = (difficulty) => {
  switch (difficulty?.toLowerCase()) {
    case "easy":
      return "bg-green-700 text-white";
    case "medium":
      return "bg-yellow-700 text-white";
    case "hard":
      return "bg-red-600 text-white";
    default:
      return "bg-gray-300 text-gray-900";
  }
};