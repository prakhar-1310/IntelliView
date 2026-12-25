import axiosInstance from "./axios";

/**
 * Runs code in the online sandbox. Never throws: problems are returned as `error`.
 * @returns {Promise<{success: boolean, output?: string, error?: string}>}
 */
export async function executeCode(language, code) {
  try {
    const { data } = await axiosInstance.post("/execute", { language, code });
    if (!data.success) return data;
    return { success: true, output: data.output || "No output" };
  } catch (error) {
    const reason = error.response?.data?.error || error.response?.data?.message;
    return { success: false, error: reason || `Failed to execute code: ${error.message}` };
  }
}
