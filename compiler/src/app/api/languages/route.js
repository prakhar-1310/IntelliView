import { fail } from "../../../lib/api.js";
import { getInstalled } from "../../../lib/installed.js";
import { findKey } from "../../../lib/keys.js";

/** The languages that can be used right now, for a program that has a key. */
export async function GET(request) {
  if (!(await findKey(request))) return fail(401, "Missing or wrong key");

  const installed = await getInstalled();
  return Response.json(
    (installed?.languages ?? []).map(({ id, name, installedVersion }) => ({ id, name, version: installedVersion }))
  );
}
