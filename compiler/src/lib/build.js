import { Sandbox, Snapshot } from "@vercel/sandbox";
import { findLanguage } from "./catalog.js";
import { collection } from "./db.js";
import { execute } from "./execute.js";
import { findVersion, getInstalled, saveInstalled } from "./installed.js";

// Installing takes longer than one request may last. So the browser asks for one step after the
// other, and all steps work in the same sandbox. Programs keep running on the current copy, which
// is only replaced in the last step. A build that nobody continues ends with its sandbox.
const ID = "build";
const SANDBOX_MS = 30 * 60 * 1000;
const STEP_SECONDS = 230; // a request may take 300

const PREPARE_SCRIPT = "apt-get update -qq";
const REPAIR_SCRIPT = "dpkg --configure -a; apt-get install -f -y -qq";
const CLEAN_UP_SCRIPT = "apt-get clean; rm -rf /var/lib/apt/lists/* /tmp/*";

const installScript = ({ packages, setup = "" }) => `
apt-get install -y -qq --no-install-recommends ${packages.join(" ")} > /dev/null
${setup}
`;

const settings = () => collection("settings");
const logFailure = (action) => (error) => console.error(`Could not ${action}:`, error.message);

async function runAsRoot(sandbox, script) {
  const command = await sandbox.runCommand({
    cmd: "timeout",
    args: ["-k", "5", String(STEP_SECONDS), "bash", "-c", `set -e; export DEBIAN_FRONTEND=noninteractive\n${script}`],
    sudo: true,
  });
  if (command.exitCode === 0) return;
  if (command.exitCode === 124) throw new Error("Installing took too long");
  throw new Error((await command.stderr()).trim().slice(-500) || `Installing ended with code ${command.exitCode}`);
}

/** Installs a language and runs its sample. Throws if one of the two fails. Returns the version. */
async function install(sandbox, language) {
  await runAsRoot(sandbox, installScript(language));

  // without internet access, like every program later
  await sandbox.update({ networkPolicy: "deny-all" });
  try {
    const { success, error } = await execute(sandbox, language, language.sample);
    if (!success) throw new Error(`The test program failed: ${error}`);
  } finally {
    await sandbox.update({ networkPolicy: "allow-all" });
  }

  const version = await sandbox.runCommand({ cmd: "bash", args: ["-c", `${language.version} 2>&1`] });
  return findVersion(await version.stdout());
}

/** What the browser needs to know after each step. */
const describe = ({ sandboxName, waiting, languages, failed }) => ({
  build: sandboxName,
  next: waiting.length > 0 ? findLanguage(waiting[0]).name : null,
  finished: languages.length + failed.length,
  total: languages.length + failed.length + waiting.length,
  failed,
});

/** Starts to install exactly these languages. A build that is still running is given up. */
export async function startBuild(ids) {
  const previous = await (await settings()).findOne({ _id: ID });
  if (previous) await stopSandbox(previous.sandboxName);

  const sandbox = await Sandbox.create({
    image: "vercel/sandbox/ubuntu",
    resources: { vcpus: 2 },
    timeout: SANDBOX_MS,
    persistent: false,
  });
  const build = { sandboxName: sandbox.name, waiting: ids, languages: [], failed: [] };

  try {
    await runAsRoot(sandbox, PREPARE_SCRIPT);
    await (await settings()).replaceOne({ _id: ID }, build, { upsert: true });
  } catch (error) {
    await sandbox.stop().catch(logFailure("stop the sandbox"));
    throw error;
  }
  return describe(build);
}

/** Installs the next language or, when there is none left, starts using the result. */
export async function continueBuild(sandboxName) {
  const build = await (await settings()).findOne({ _id: ID, sandboxName });
  if (!build) throw new Error("This installation was replaced by a newer one");

  const sandbox = await Sandbox.get({ name: sandboxName });
  const [id, ...waiting] = build.waiting;
  if (!id) return finishBuild(build, sandbox);

  const language = findLanguage(id);
  build.waiting = waiting;
  try {
    build.languages.push({ id, version: await install(sandbox, language) });
  } catch (error) {
    build.failed.push({ id, name: language.name, error: error.message });
    // a half-installed package would make all others fail too
    await runAsRoot(sandbox, REPAIR_SCRIPT).catch(logFailure("repair the packages"));
  }
  await (await settings()).replaceOne({ _id: ID, sandboxName }, build);
  return describe(build);
}

async function finishBuild(build, sandbox) {
  const { languages, failed } = build;
  const current = await getInstalled();
  await (await settings()).deleteOne({ _id: ID, sandboxName: build.sandboxName });

  try {
    // never switch off a language that is in use, only because it could not be installed again
    const lost = failed.filter(({ id }) => current?.languages.some((language) => language.id === id));
    if (lost.length > 0 || languages.length === 0) {
      const reasons = (lost.length > 0 ? lost : failed).map(({ name, error }) => `${name}: ${error}`);
      throw new Error(`Nothing was changed.\n${reasons.join("\n")}`);
    }

    await runAsRoot(sandbox, CLEAN_UP_SCRIPT);
    const { snapshotId, sizeBytes } = await sandbox.snapshot({ expiration: 0 }); // 0 = keep it forever
    await saveInstalled({ snapshotId, sizeBytes, languages });
  } finally {
    await sandbox.stop().catch(logFailure("stop the sandbox"));
  }

  if (current) {
    // the new copy already works, so a leftover old one is only wasted storage
    await Snapshot.get({ snapshotId: current.snapshotId })
      .then((snapshot) => snapshot.delete())
      .catch(logFailure("delete the old snapshot"));
  }
  return { ...describe(build), done: true };
}

async function stopSandbox(name) {
  await Sandbox.get({ name })
    .then((sandbox) => sandbox.stop())
    .catch(logFailure("stop the previous installation"));
}
