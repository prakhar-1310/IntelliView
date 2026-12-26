import { adminOnly, respondWithRun } from "../../../lib/api.js";

export const maxDuration = 60;

/** Runs code from the admin page, without a key. */
export const POST = adminOnly((request) => respondWithRun(request));
