import axiosInstance from "./axios";

const SUPPORTED_LANGUAGES = ["python", "java", "cpp"];

/**
 * @param {string} language - programming language
 * @param {string} code - source code to executed
 * @returns {Promise<{success:boolean, output?:string, error?: string}>}
 */
export async function executeCode(language, code) {
  try {
    if (!SUPPORTED_LANGUAGES.includes(language)) {
      return {
        success: false,
        error: `Unsupported language: ${language}`,
      };
    }

    const response = await axiosInstance.post("/execute", {
      language,
      files: [
        {
          name: `main.${getFileExtension(language)}`,
          content: code,
        },
      ],
    });

    const data = response.data;

    if (!data || !data.run) {
      return {
        success: false,
        error: "Invalid response from executor",
      };
    }

    const output = data.run.output || "";
    const stderr = data.run.error || "";

    if (!data.run.success) {
      return {
        success: false,
        output: output,
        error: stderr || "Execution failed",
      };
    }

    return {
      success: true,
      output: output || "No output",
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.error || error.response?.data?.message || `Failed to execute code: ${error.message}`,
    };
  }
}

function getFileExtension(language) {
  const extensions = {
    python: "py",
    java: "java",
    cpp: "cpp",
  };

  return extensions[language] || "txt";
}