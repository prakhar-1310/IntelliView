"use client";

import Keys from "./Keys";
import Languages from "./Languages";
import TestBox from "./TestBox";
import Usage from "./Usage";
import { useAction } from "./useAction";

export default function Dashboard({ catalog, installed, keys, runs, monthlyRuns }) {
  const { run, isBusy } = useAction();

  const handleLogout = async () => {
    // a full reload, so that no admin data stays behind in the browser
    if (await run("/api/logout")) window.location.reload();
  };

  return (
    <>
      <header className="border-b border-black/5 bg-white">
        <div className="max-w-5xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl text-primary">Origin Compiler</h1>
            <p className="text-sm text-black/60">Runs code in up to {catalog.length} languages</p>
          </div>
          <button onClick={handleLogout} disabled={isBusy} className="btn btn-outline">
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 grid gap-6 md:grid-cols-2 items-start">
        <Languages catalog={catalog} installed={installed} />
        <TestBox languages={installed?.languages ?? []} />
        <Keys keys={keys} />
        <Usage runs={runs} monthlyRuns={monthlyRuns} />
      </main>
    </>
  );
}
