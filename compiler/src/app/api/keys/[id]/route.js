import { adminOnly } from "../../../../lib/api.js";
import { deleteKey } from "../../../../lib/keys.js";

export const DELETE = adminOnly(async (request, { params }) => {
  await deleteKey((await params).id);
  return Response.json({ ok: true });
});
