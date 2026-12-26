import { useRouter } from "next/navigation";
import LocalDate from "./LocalDate";
import { useAction } from "./useAction";

export default function Compilers({ compilers }) {
  const router = useRouter();
  const { run, isBusy, error } = useAction();

  const handleInstall = async () => {
    if (compilers && !confirm("Install the newest versions? Code keeps running on the current ones until then.")) return;
    if (await run("/api/compilers")) router.refresh();
  };

  return (
    <section className="card space-y-4">
      <h2 className="card-title">Compilers</h2>

      {compilers ? (
        <>
          <ul className="space-y-1.5 text-sm">
            {compilers.versions.map((version) => (
              <li key={version} className="flex items-center gap-2">
                <span className="text-success">✓</span>
                {version}
              </li>
            ))}
          </ul>
          <p className="text-xs text-black/50">
            Installed <LocalDate value={compilers.installedAt} />
          </p>
        </>
      ) : (
        <p className="text-sm">Nothing is installed yet. Install Python, Java and C++ to start running code.</p>
      )}

      {error && (
        <p role="alert" className="text-sm text-error whitespace-pre-wrap break-words">
          {error}
        </p>
      )}
      <button onClick={handleInstall} disabled={isBusy} className={`btn ${compilers ? "btn-outline" : "btn-primary"}`}>
        {isBusy ? "Installing, about a minute..." : compilers ? "Update compilers" : "Install compilers"}
      </button>
    </section>
  );
}
