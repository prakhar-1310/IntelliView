import { CATALOG, findLanguage } from "./catalog.js";
import { collection } from "./db.js";

const ID = "compilers";

/** "Python 3.14.3" -> "3.14.3" */
export const findVersion = (text) => text.match(/\d+(\.\d+)*/)?.[0] ?? "";

// before languages could be chosen, only the versions of these three were saved
const fromOldFormat = (versions) =>
  ["python", "java", "cpp"].map((id, index) => ({ id, version: findVersion(versions[index]) }));

/**
 * What is installed: { snapshotId, sizeBytes, installedAt, languages }, or null.
 * Each language is its catalog entry with the installed version.
 */
export async function getInstalled() {
  const saved = await (await collection("settings")).findOne({ _id: ID });
  if (!saved?.snapshotId) return null;

  const versions = saved.languages ?? fromOldFormat(saved.versions);
  return {
    snapshotId: saved.snapshotId,
    sizeBytes: saved.sizeBytes,
    installedAt: saved.installedAt,
    languages: versions
      .filter(({ id }) => findLanguage(id))
      .map(({ id, version }) => ({ ...findLanguage(id), installedVersion: version })),
  };
}

/** From now on, runs start from this copy. `languages` is a list of { id, version }. */
export async function saveInstalled({ snapshotId, sizeBytes, languages }) {
  const order = CATALOG.map(({ id }) => id);
  languages = languages.toSorted((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  await (
    await collection("settings")
  ).updateOne(
    { _id: ID },
    { $set: { snapshotId, sizeBytes, languages, installedAt: new Date() }, $unset: { versions: "", lockedUntil: "" } },
    { upsert: true }
  );
}
