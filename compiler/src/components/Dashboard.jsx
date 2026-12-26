"use client";

import Compilers from "./Compilers";
import Keys from "./Keys";
import TestBox from "./TestBox";
import Usage from "./Usage";
import { useAction } from "./useAction";

export default function Dashboard({ compilers, keys, runs, monthlyRuns }) {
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
            <h1 className="text-2xl text-primary">IntelliView Compiler</h1>
            <p className="text-sm text-black/60">Runs Python, Java and C++ code for IntelliView</p>
          </div>
          <button onClick={handleLogout} disabled={isBusy} className="btn btn-outline">
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 grid gap-6 md:grid-cols-2 items-start">
        <Compilers compilers={compilers} />
        <Usage runs={runs} monthlyRuns={monthlyRuns} />
        <Keys keys={keys} />
        <TestBox isReady={Boolean(compilers)} />
      </main>
    </>
  );
}
