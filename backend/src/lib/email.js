import { ENV } from "./env.js";

const TIMEOUT_MS = 10_000;

export const isEmailConfigured = Boolean(ENV.RESEND_API_KEY && ENV.EMAIL_FROM && ENV.APP_URL);

/**
 * Sends an email through Resend, or does nothing if that is not set up. Throws if sending fails.
 * @param {object} email { subject, html, text } from emailTemplates.js, with `to` and maybe `replyTo`
 * @param {string} [onceKey] an email with the same key is not sent again within 24 hours
 */
export async function sendEmail({ to, replyTo, subject, html, text }, onceKey) {
  if (!isEmailConfigured) {
    console.log(`Email not sent, because Resend is not set up: ${subject}`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ENV.RESEND_API_KEY}`,
      ...(onceKey && { "Idempotency-Key": onceKey }),
    },
    body: JSON.stringify({ from: ENV.EMAIL_FROM, to, reply_to: replyTo, subject, html, text }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const { message } = await response.json().catch(() => ({}));
    throw new Error(`Resend answered ${response.status}: ${message ?? "no reason given"}`);
  }
}
