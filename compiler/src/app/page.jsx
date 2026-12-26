import Dashboard from "../components/Dashboard";
import LoginForm from "../components/LoginForm";
import { getCompilers } from "../lib/compilers.js";
import { listKeys } from "../lib/keys.js";
import { isLoggedIn } from "../lib/session.js";
import { getRunsThisMonth, MONTHLY_RUNS } from "../lib/usage.js";

// Never build this page in advance: it depends on who is looking
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isLoggedIn())) return <LoginForm />;

  const [compilers, keys, runs] = await Promise.all([getCompilers(), listKeys(), getRunsThisMonth()]);

  return (
    <Dashboard
      compilers={compilers && { versions: compilers.versions, installedAt: compilers.installedAt }}
      keys={keys}
      runs={runs}
      monthlyRuns={MONTHLY_RUNS}
    />
  );
}
