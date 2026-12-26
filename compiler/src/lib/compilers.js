import { Sandbox, Snapshot } from "@vercel/sandbox";
import { collection } from "./db.js";

const ID = "compilers";
const LOCK_MS = 5 * 60 * 1000;

const INSTALL_SCRIPT = `
set -e
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq --no-install-recommends python3 g++ openjdk-21-jdk-headless > /dev/null
rm -rf /var/lib/apt/lists/*

# compiled in advance, because including all of C++ takes seconds every time
mkdir -p /opt/pch
echo '#include <bits/stdc++.h>' > /opt/pch/all.h
g++ -std=c++20 /opt/pch/all.h
`;

const VERSIONS_SCRIPT = `
python3 --version
javac -version 2>&1 | sed 's/javac/Java/'
echo "C++ (GCC $(g++ -dumpfullversion))"
`;

const settings = () => collection("settings");

/** What is installed: { snapshotId, versions, installedAt }, or null. */
export async function getCompilers() {
  const saved = await (await settings()).findOne({ _id: ID });
  return saved?.snapshotId ? saved : null;
}

async function runAsRoot(sandbox, script) {
  const command = await sandbox.runCommand({ cmd: "bash", args: ["-c", script], sudo: true });
  if (command.exitCode !== 0) throw new Error(`Installation failed: ${(await command.stderr()).slice(-500)}`);
  return command.stdout();
}

async function buildSnapshot() {
  const sandbox = await Sandbox.create({
    image: "vercel/sandbox/ubuntu",
    resources: { vcpus: 2 },
    timeout: LOCK_MS,
    persistent: false,
  });

  try {
    await runAsRoot(sandbox, INSTALL_SCRIPT);
    const versions = (await runAsRoot(sandbox, VERSIONS_SCRIPT)).trim().split("\n");
    const { snapshotId } = await sandbox.snapshot({ expiration: 0 }); // 0 = keep it forever
    return { snapshotId, versions };
  } finally {
    await sandbox.stop();
  }
}

/** Takes the install lock, so that two clicks do not install twice. False if it is taken. */
async function lock() {
  const now = Date.now();
  try {
    const result = await (await settings()).updateOne(
      { _id: ID, $or: [{ lockedUntil: null }, { lockedUntil: { $lt: now } }] },
      { $set: { lockedUntil: now + LOCK_MS } },
      { upsert: true }
    );
    return result.modifiedCount + result.upsertedCount === 1;
  } catch (error) {
    if (error.code === 11000) return false; // it exists, but is locked
    throw error;
  }
}

/** Installs the compilers in a sandbox and saves a copy of it, which every run starts from. */
export async function installCompilers() {
  if (!(await lock())) throw new Error("An installation is already running. Please wait a minute.");

  const previous = await getCompilers();
  try {
    const { snapshotId, versions } = await buildSnapshot();
    await (await settings()).updateOne({ _id: ID }, { $set: { snapshotId, versions, installedAt: new Date() } });
  } finally {
    await (await settings()).updateOne({ _id: ID }, { $unset: { lockedUntil: "" } });
  }

  if (previous) {
    // the new copy already works, so a leftover old one is only wasted storage
    await Snapshot.get({ snapshotId: previous.snapshotId })
      .then((snapshot) => snapshot.delete())
      .catch((error) => console.error("Could not delete the old snapshot:", error.message));
  }
}
