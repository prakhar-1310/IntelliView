import { adminOnly, fail } from "../../../lib/api.js";
import { createKey } from "../../../lib/keys.js";

/** Creates a key. Body: { name }. The key itself is only sent this once. */
export const POST = adminOnly(async (request) => {
  const { name } = await request.json().catch(() => ({}));
  const trimmed = typeof name === "string" ? name.trim().slice(0, 60) : "";
  if (!trimmed) return fail(400, "Give the key a name");

  return Response.json({ key: await createKey(trimmed) }, { status: 201 });
});
