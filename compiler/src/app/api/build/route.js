import { adminOnly, fail } from "../../../lib/api.js";
import { startBuild } from "../../../lib/build.js";
import { CATALOG } from "../../../lib/catalog.js";

export const maxDuration = 300;

/** Starts to install languages. Body: { languages: [id] }, all that should be installed afterwards. */
export const POST = adminOnly(async (request) => {
  const { languages } = await request.json().catch(() => ({}));
  if (!Array.isArray(languages)) return fail(400, "Choose at least one language");

  const ids = CATALOG.map(({ id }) => id).filter((id) => languages.includes(id));
  if (ids.length === 0) return fail(400, "Choose at least one language");

  return Response.json(await startBuild(ids));
});
