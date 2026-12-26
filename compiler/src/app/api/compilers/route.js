import { adminOnly } from "../../../lib/api.js";
import { installCompilers } from "../../../lib/compilers.js";

export const maxDuration = 300;

/** Installs, or reinstalls, the compilers. Takes about a minute. */
export const POST = adminOnly(async () => {
  await installCompilers();
  return Response.json({ ok: true });
});
