import { useState } from "react";
import { useRouter } from "next/navigation";
import LocalDate from "./LocalDate";
import { useAction } from "./useAction";

function NewKey({ value, onClose }) {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setIsCopied(true);
  };

  return (
    <div className="border border-secondary/50 bg-secondary/10 rounded-lg p-4 space-y-3">
      <p className="text-sm">
        <strong>Copy this key now.</strong> It is not saved anywhere and cannot be shown again.
      </p>
      <code className="block text-sm break-all bg-white border border-black/10 rounded p-3">{value}</code>
      <div className="flex gap-3">
        <button onClick={handleCopy} className="btn btn-primary">
          {isCopied ? "Copied" : "Copy key"}
        </button>
        <button onClick={onClose} className="btn btn-outline">
          Done
        </button>
      </div>
    </div>
  );
}

export default function Keys({ keys }) {
  const router = useRouter();
  const { run, isBusy, error } = useAction();
  const [name, setName] = useState("");
  const [newKey, setNewKey] = useState(null);

  const handleCreate = async (event) => {
    event.preventDefault();
    const created = await run("/api/keys", { body: { name } });
    if (!created) return;
    setNewKey(created.key);
    setName("");
    router.refresh();
  };

  const handleDelete = async (key) => {
    if (!confirm(`Delete "${key.name}"? Programs using this key stop working immediately.`)) return;
    if (await run(`/api/keys/${key.id}`, { method: "DELETE" })) router.refresh();
  };

  return (
    <section className="card space-y-5 md:col-span-2">
      <h2 className="card-title">Keys</h2>

      {newKey && <NewKey value={newKey} onClose={() => setNewKey(null)} />}

      <form onSubmit={handleCreate} className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1">
          <label htmlFor="key-name" className="label mb-2">
            Name
          </label>
          <input
            id="key-name"
            required
            maxLength={60}
            placeholder="IntelliView backend"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input"
          />
        </div>
        <button disabled={isBusy} className="btn btn-primary">
          Create key
        </button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      {keys.length === 0 ? (
        <p className="text-sm text-black/50">No keys yet.</p>
      ) : (
        <ul className="divide-y divide-black/5 border-t border-black/5">
          {keys.map((key) => (
            <li key={key.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-medium truncate">
                  {key.name} <code className="text-xs text-black/50">…{key.ending}</code>
                </p>
                <p className="text-xs text-black/50">
                  {key.runs.toLocaleString("en-US")} runs ·{" "}
                  {key.lastUsedAt ? (
                    <>
                      last used <LocalDate value={key.lastUsedAt} />
                    </>
                  ) : (
                    "never used"
                  )}
                </p>
              </div>
              <button
                onClick={() => handleDelete(key)}
                disabled={isBusy}
                className="btn btn-outline text-error"
                aria-label={`Delete ${key.name}`}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
