import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE = "admin_session";
const LIFETIME_SECONDS = 12 * 60 * 60;
const MIN_PASSWORD_LENGTH = 12;

const sha256 = (text) => crypto.createHash("sha256").update(text).digest();
const isSame = (a, b) => crypto.timingSafeEqual(sha256(a), sha256(b));

export const isPasswordConfigured = () => (process.env.ADMIN_PASSWORD?.length ?? 0) >= MIN_PASSWORD_LENGTH;
export const isCorrectPassword = (password) => isSame(String(password), process.env.ADMIN_PASSWORD);

// Sessions are signed with a key made from the password, so changing it logs everyone out.
// scrypt is slow on purpose: a stolen cookie must not help in guessing the password.
let signingKey;
const sign = (text) => {
  signingKey ??= crypto.scryptSync(process.env.ADMIN_PASSWORD, "admin-session", 32);
  return crypto.createHmac("sha256", signingKey).update(text).digest("base64url");
};

export async function startSession() {
  const expiresAt = String(Date.now() + LIFETIME_SECONDS * 1000);
  (await cookies()).set(COOKIE, `${expiresAt}.${sign(expiresAt)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: LIFETIME_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isLoggedIn() {
  if (!isPasswordConfigured()) return false;
  const [expiresAt, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(signature) && isSame(signature, sign(expiresAt)) && Number(expiresAt) > Date.now();
}
