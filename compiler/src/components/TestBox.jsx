import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "./useAction";

export default function TestBox({ languages }) {
  const router = useRouter();
  const { run, isBusy, error } = useAction();
  const [chosenId, setChosenId] = useState(null);
  const [draft, setDraft] = useState(null); // null: the sample, unchanged
  const [result, setResult] = useState(null);

  // the chosen language can disappear when the installed ones change
  const language = languages.find(({ id }) => id === chosenId) ?? languages[0];
  const code = draft ?? language?.sample ?? "";

  const handleLanguage = (event) => {
    setChosenId(event.target.value);
    setDraft(null);
    setResult(null);
  };

  const handleRun = async () => {
    setResult(null);
    const startedAt = performance.now();
    const answer = await run("/api/test", { body: { language: language.id, code } });
    if (answer) setResult({ ...answer, seconds: ((performance.now() - startedAt) / 1000).toFixed(1) });
    router.refresh(); // updates the number of runs
  };

  return (
    <section className="card space-y-4 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="card-title">Test</h2>
        {language && (
          <select
            aria-label="Language"
            value={language.id}
            onChange={handleLanguage}
            disabled={isBusy}
            className="input w-auto"
          >
            {languages.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
      </div>

      <textarea
        aria-label="Code"
        rows={9}
        spellCheck={false}
        value={code}
        onChange={(event) => setDraft(event.target.value)}
        className="input font-mono"
      />

      <button onClick={handleRun} disabled={isBusy || !language} className="btn btn-primary">
        {isBusy ? "Running..." : language ? "Run" : "Install a language first"}
      </button>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      {result && (
        <div className="space-y-2" aria-live="polite">
          <p className="text-xs text-black/50">Finished in {result.seconds} seconds</p>
          <pre className="text-sm bg-cream border border-black/5 rounded-lg p-4 max-h-80 overflow-auto whitespace-pre-wrap break-words">
            {result.output}
            {result.error && <span className="text-error">{result.error}</span>}
          </pre>
        </div>
      )}
    </section>
  );
}
