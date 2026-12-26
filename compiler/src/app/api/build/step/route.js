import { adminOnly, fail } from "../../../../lib/api.js";
import { continueBuild } from "../../../../lib/build.js";

export const maxDuration = 300;

/** Does the next step of an installation. Body: { build }. Call it again until the answer has done: true. */
export const POST = adminOnly(async (request) => {
  const { build } = await request.json().catch(() => ({}));
  if (typeof build !== "string") return fail(400, "Which installation?");

  return Response.json(await continueBuild(build));
});
