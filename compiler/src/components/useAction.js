import { useState } from "react";

/** Calls our API and returns the answer. Throws an Error with a readable message if it fails. */
async function request(path, { method = "POST", body } = {}) {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `The server answered with an error (${response.status})`);
  return data;
}

/** Runs one API request at a time, and keeps track of whether it is busy or failed. */
export function useAction() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  /** Resolves to the answer, or to null if it failed. */
  const run = async (path, options) => {
    setIsBusy(true);
    setError("");
    try {
      return await request(path, options);
    } catch (failure) {
      setError(failure.message);
      return null;
    } finally {
      setIsBusy(false);
    }
  };

  return { run, isBusy, error };
}
