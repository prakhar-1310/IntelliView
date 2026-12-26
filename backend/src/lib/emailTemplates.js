import { ENV } from "./env.js";

const PRIMARY = "#451a21";
const GOLD = "#d4af37";
const CREAM = "#fdfcfb";
const FONT = "Arial, Helvetica, sans-serif";

const pageUrl = (path) => new URL(path, ENV.APP_URL).href;

/** Names and titles are written by users: keep them on one line and short. */
const clean = (text, maxLength = 80) => {
  const line = String(text ?? "").replace(/\s+/g, " ").trim();
  return line.length > maxLength ? `${line.slice(0, maxLength - 1)}…` : line;
};

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

// An email is a list of blocks, from which both the HTML and the plain text version are made.
const paragraph = (text) => ({
  html: `<p style="margin:0 0 16px">${escapeHtml(text)}</p>`,
  text,
});

const highlight = (label, value) => ({
  html: `<div style="margin:0 0 20px;padding:16px;background:${CREAM};border:1px solid #eadfce;border-radius:8px;text-align:center">
<div style="font-size:12px;color:#777">${escapeHtml(label)}</div>
<div style="font-size:26px;font-weight:bold;letter-spacing:2px;color:${PRIMARY}">${escapeHtml(value)}</div>
</div>`,
  text: `${label}: ${value}`,
});

const list = (title, items) => ({
  html: `<p style="margin:0 0 6px;font-weight:bold;color:${PRIMARY}">${escapeHtml(title)}</p>
<ul style="margin:0 0 16px;padding-left:20px">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`,
  text: [title, ...items.map((item) => `- ${item}`)].join("\n"),
});

const button = (label, path) => ({
  html: `<p style="margin:24px 0"><a href="${escapeHtml(pageUrl(path))}" style="display:inline-block;padding:12px 24px;background:${PRIMARY};color:#ffffff;font-weight:bold;text-decoration:none;border-radius:8px">${escapeHtml(label)}</a></p>`,
  text: `${label}: ${pageUrl(path)}`,
});

const createEmail = (subject, blocks, footer) => ({
  subject,
  text: [...blocks.map((block) => block.text), `--\nIntelliView\n${footer}`].join("\n\n"),
  html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px 12px;background:${CREAM};font-family:${FONT};font-size:15px;line-height:1.6;color:#333333">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #eadfce;border-radius:8px">
<tr><td style="padding:18px 28px;background:${PRIMARY};border-bottom:4px solid ${GOLD};border-radius:8px 8px 0 0;color:#ffffff;font-family:Georgia,serif;font-size:20px">IntelliView</td></tr>
<tr><td style="padding:28px 28px 8px">
${blocks.map((block) => block.html).join("\n")}
</td></tr>
<tr><td style="padding:14px 28px;border-top:1px solid #eeeeee;font-size:12px;color:#777777">${escapeHtml(footer)}</td></tr>
</table>
</body>
</html>`,
});

/** `problem` is null when its title must not be shown to strangers. */
export function invitationEmail({ hostName, problem, difficulty, sessionId, sessionCode }) {
  const host = clean(hostName, 60);
  const task = problem ? `You will solve "${clean(problem)}" (${difficulty}) together` : "You will solve a coding problem together";

  return createEmail(
    `${host} invites you to a coding interview`,
    [
      paragraph("Hello,"),
      paragraph(`${host} is waiting for you in a live coding interview on IntelliView. ${task}, with video, chat and a shared code editor.`),
      button("Join the interview", `/session/${sessionId}`),
      paragraph("You need to sign in first. If the button does not work, sign in and enter this room code on the dashboard:"),
      highlight("Room code", sessionCode),
      paragraph("The room is open now and closes when the host ends the interview, or after 24 hours."),
    ],
    `${host} entered your email address on IntelliView to send you this invitation. If you do not know them, you can ignore it.`
  );
}

export function reportEmail({ name, interview }) {
  const { topic, topicLabel, difficulty, overallScore, grade, summary, strengths, areasToImprove } = interview;
  const subject = clean(topicLabel || topic, 60);
  const points = (items) => items.slice(0, 4).map((item) => clean(item, 300));

  return createEmail(
    `Your mock interview report: ${subject}`,
    [
      paragraph(`Hello ${clean(name, 60)},`),
      paragraph(`here is the result of your mock interview about ${subject} (${difficulty}).`),
      overallScore != null && highlight("Your score", `${overallScore} / 100${grade ? ` · ${clean(grade, 5)}` : ""}`),
      summary && paragraph(clean(summary, 800)),
      strengths.length > 0 && list("What went well", points(strengths)),
      areasToImprove.length > 0 && list("What to improve", points(areasToImprove)),
      paragraph("The feedback on every single answer is in your interview history."),
      button("Open my interviews", "/mock-interview"),
    ].filter(Boolean),
    "You receive this email because you finished a mock interview on IntelliView."
  );
}

export function welcomeEmail({ name }) {
  return createEmail(
    "Welcome to IntelliView",
    [
      paragraph(`Hello ${clean(name, 60)},`),
      paragraph("welcome to IntelliView! This is what you can do now:"),
      list("Get ready for your next interview", [
        "Solve coding problems in Python, Java and C++, with hints when you are stuck",
        "Take a mock interview with AI and get a report on your answers",
        "Start a live interview with a friend, with video and a shared code editor",
        "See your LeetCode and Codeforces progress in CodeFolio",
      ]),
      button("Open IntelliView", "/dashboard"),
    ],
    "You receive this email once, because you created an account on IntelliView."
  );
}
