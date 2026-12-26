import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LocalDate from "./LocalDate";
import { useAction } from "./useAction";

const POPULAR = ["python", "java", "cpp"];

function Progress({ progress }) {
  const { next, finished = 0, total = 0 } = progress;
  const text = !total ? "Starting a new sandbox..." : next ? `Installing and testing ${next}...` : "Saving...";

  return (
    <div className="space-y-2" aria-live="polite">
      <p className="text-sm">
        {text}{" "}
        {total > 0 && (
          <span className="text-black/50">
            {finished} of {total} finished
          </span>
        )}
      </p>
      <div className="h-2 rounded-full bg-black/5 overflow-hidden">
        <div className="h-full bg-secondary" style={{ width: `${total ? (finished / total) * 100 : 0}%` }} />
      </div>
      <p className="text-xs text-black/50">Keep this page open. Programs keep running as before until this is finished.</p>
    </div>
  );
}

export default function Languages({ catalog, installed }) {
  const router = useRouter();
  const { run, error } = useAction();
  const versions = new Map(installed?.languages.map(({ id, version }) => [id, version]));
  const [chosen, setChosen] = useState(() => (installed ? [...versions.keys()] : POPULAR));
  const [progress, setProgress] = useState(null); // only while installing
  const [failed, setFailed] = useState([]);
  const isInstalling = progress !== null;

  useEffect(() => {
    if (!isInstalling) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isInstalling]);

  const toggle = (id) =>
    setChosen((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id]));

  const removed = [...versions.keys()].filter((id) => !chosen.includes(id));
  const isChanged = removed.length > 0 || chosen.some((id) => !versions.has(id));

  const handleInstall = async () => {
    const names = catalog.filter(({ id }) => removed.includes(id)).map(({ name }) => name);
    if (names.length > 0 && !confirm(`Remove ${names.join(", ")}? Code in these languages will no longer run.`)) return;

    setFailed([]);
    setProgress({});
    let step = await run("/api/build", { body: { languages: chosen } });
    while (step && !step.done) {
      setProgress(step);
      step = await run("/api/build/step", { body: { build: step.build } });
    }
    setProgress(null);

    if (step) {
      setFailed(step.failed);
      setChosen((current) => current.filter((id) => !step.failed.some((language) => language.id === id)));
      router.refresh();
    }
  };

  return (
    <section className="card space-y-5 md:col-span-2">
      <div>
        <h2 className="card-title">Languages</h2>
        <p className="text-sm text-black/60 mt-1">
          {installed ? (
            <>
              {versions.size} installed on <LocalDate value={installed.installedAt} />
              {installed.sizeBytes > 0 && `, ${(installed.sizeBytes / 1e9).toFixed(1)} of 15 GB storage used`}
            </>
          ) : (
            "Nothing is installed yet. Choose the languages you need."
          )}
        </p>
      </div>

      <fieldset disabled={isInstalling} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <legend className="sr-only">Languages to install</legend>
        {catalog.map(({ id, name }) => (
          <label
            key={id}
            className={`flex items-start gap-2.5 border rounded-lg p-3 text-sm ${
              isInstalling ? "opacity-60" : "cursor-pointer hover:border-primary/40"
            } ${chosen.includes(id) ? "border-primary/40 bg-primary/5" : "border-black/10"}`}
          >
            <input
              type="checkbox"
              checked={chosen.includes(id)}
              onChange={() => toggle(id)}
              className="mt-0.5 accent-primary"
            />
            <span className="min-w-0">
              <span className="block font-medium">{name}</span>
              <span className={`block text-xs ${versions.has(id) ? "text-success" : "text-black/40"}`}>
                {versions.has(id) ? `✓ ${versions.get(id)}` : "Not installed"}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      {progress && <Progress progress={progress} />}
      {error && (
        <p role="alert" className="text-sm text-error whitespace-pre-wrap break-words">
          {error}
        </p>
      )}
      {failed.length > 0 && (
        <div role="alert" className="text-sm text-error space-y-1">
          <p>These could not be installed. All others are ready.</p>
          {failed.map((language) => (
            <p key={language.id} className="whitespace-pre-wrap break-words">
              {language.name}: {language.error}
            </p>
          ))}
        </div>
      )}

      <button
        onClick={handleInstall}
        disabled={isInstalling || chosen.length === 0}
        className={`btn ${isChanged ? "btn-primary" : "btn-outline"}`}
      >
        {isInstalling
          ? "Installing..."
          : chosen.length === 0
            ? "Choose at least one"
            : !installed
              ? "Install"
              : isChanged
                ? "Save changes"
                : "Update to the newest versions"}
      </button>
    </section>
  );
}
