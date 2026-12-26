import Dashboard from "../components/Dashboard";
import LoginForm from "../components/LoginForm";
import { CATALOG } from "../lib/catalog.js";
import { getInstalled } from "../lib/installed.js";
import { listKeys } from "../lib/keys.js";
import { isLoggedIn } from "../lib/session.js";
import { getRunsThisMonth, MONTHLY_RUNS } from "../lib/usage.js";

// Never build this page in advance: it depends on who is looking
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isLoggedIn())) return <LoginForm />;

  const [installed, keys, runs] = await Promise.all([getInstalled(), listKeys(), getRunsThisMonth()]);

  return (
    <Dashboard
      catalog={CATALOG.map(({ id, name }) => ({ id, name }))}
      installed={
        installed && {
          installedAt: installed.installedAt,
          sizeBytes: installed.sizeBytes,
          languages: installed.languages.map(({ id, name, sample, installedVersion }) => ({
            id,
            name,
            sample,
            version: installedVersion,
          })),
        }
      }
      keys={keys}
      runs={runs}
      monthlyRuns={MONTHLY_RUNS}
    />
  );
}
