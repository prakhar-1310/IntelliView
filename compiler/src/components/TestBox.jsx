import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "./useAction";

const EXAMPLES = {
  python: { name: "Python", code: 'print("Hello from Python")' },
  java: {
    name: "Java",
    code: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java");\n    }\n}',
  },
  cpp: {
    name: "C++",
    code: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello from C++" << endl;\n}',
  },
};

export default function TestBox({ isReady }) {
  const router = useRouter();
  const { run, isBusy, error } = useAction();
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState(EXAMPLES.python.code);
  const [result, setResult] = useState(null);

  const handleLanguage = (next) => {
    setLanguage(next);
    setCode(EXAMPLES[next].code);
    setResult(null);
  };

  const handleRun = async () => {
    setResult(null);
    const startedAt = performance.now();
    const answer = await run("/api/test", { body: { language, code } });
    if (answer) setResult({ ...answer, seconds: ((performance.now() - startedAt) / 1000).toFixed(1) });
    router.refresh(); // updates the number of runs
  };

  return (
    <section className="card space-y-4 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="card-title">Test</h2>
        <div className="flex gap-2">
          {Object.entries(EXAMPLES).map(([id, { name }]) => (
            <button
              key={id}
              onClick={() => handleLanguage(id)}
              aria-pressed={language === id}
              className={`btn px-3 py-2 ${language === id ? "btn-primary" : "btn-outline"}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <textarea
        aria-label="Code"
        rows={9}
        spellCheck={false}
        value={code}
        onChange={(event) => setCode(event.target.value)}
        className="input font-mono"
      />

      <button onClick={handleRun} disabled={isBusy || !isReady} className="btn btn-primary">
        {isBusy ? "Running..." : isReady ? "Run" : "Install the compilers first"}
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
