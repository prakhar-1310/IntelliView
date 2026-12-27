import axiosInstance from "./axios";

/**
 * Runs code in the online sandbox. Never throws: problems are returned as `error`.
 * `isAccepted` tells whether the output is what the problem with this ID expects.
 * @returns {Promise<{success: boolean, isAccepted?: boolean, output?: string, error?: string}>}
 */
export async function executeCode(language, code, problemId) {
  try {
    const { data } = await axiosInstance.post("/execute", { language, code, problemId });
    if (!data.success) return data;
    return { ...data, output: data.output || "No output" };
  } catch (error) {
    const reason = error.response?.data?.error || error.response?.data?.message;
    return { success: false, error: reason || `Failed to execute code: ${error.message}` };
  }
}
