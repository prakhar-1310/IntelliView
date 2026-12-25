import axios from "./axios";

const errorText = (error, fallback) => error.response?.data?.error || fallback;

/** AI hints for a problem, from vague to detailed. */
export async function getHints(description) {
  try {
    const response = await axios.post("/grok/hint", { description });
    return response.data.hints || ["No hint available."];
  } catch (error) {
    return [errorText(error, "Failed to fetch hint.")];
  }
}

/** Explains the mistakes in the code and gives a corrected version. */
export async function getCodeReview({ code, language, description }) {
  try {
    const response = await axios.post("/grok/debug", { code, language, description });
    return response.data.analysis;
  } catch (error) {
    return errorText(error, "Failed to analyze the code.");
  }
}
