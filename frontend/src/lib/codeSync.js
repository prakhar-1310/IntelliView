// Shares the editor's code through the session's chat channel.
// Stream allows about 5 KB of extra data per message, so longer code is sent in parts.
const MAX_PART_BYTES = 3500;
const MAX_OUTPUT_BYTES = 3500;

const encoder = new TextEncoder();
// measured as JSON, because that is how it travels (a line break takes two bytes)
const jsonBytes = (text) => encoder.encode(JSON.stringify(text)).length;

/** Splits text into pieces that each fit in one message. Always returns at least one. */
export function splitIntoParts(text, maxBytes = MAX_PART_BYTES) {
  const parts = [];
  let part = "";
  let size = 2; // the quotes around the JSON string

  for (const char of text) {
    const charSize = jsonBytes(char) - 2;
    if (size + charSize > maxBytes) {
      parts.push(part);
      part = "";
      size = 2;
    }
    part += char;
    size += charSize;
  }
  parts.push(part);
  return parts;
}

async function sendCode(channel, { code, language, userName }) {
  const parts = splitIntoParts(code);
  const syncId = crypto.randomUUID();

  for (const [index, part] of parts.entries()) {
    await channel.sendMessage({
      text: `Code updated by ${userName}`,
      sync_type: "code_change",
      sync_id: syncId,
      sync_part: index,
      sync_parts: parts.length,
      code_content: part,
      code_language: language,
      silent: true, // no unread badge for these
    });
  }
}

/**
 * Returns a function that shares a code change. Changes go out one at a time, because the
 * parts of two changes must not mix. While one is being sent, only the newest waits.
 */
export function createCodeSender(channel, userName) {
  let waiting = null;
  let sending = null;

  const sendAll = async () => {
    try {
      while (waiting) {
        const change = waiting;
        waiting = null;
        await sendCode(channel, { ...change, userName });
      }
    } finally {
      sending = null;
    }
  };

  return (change) => {
    waiting = change;
    sending ??= sendAll();
    return sending;
  };
}

export async function sendOutput(channel, { output, accepted, userName }) {
  const shorten = (text) => {
    if (!text || jsonBytes(text) <= MAX_OUTPUT_BYTES / 2) return text;
    return `${splitIntoParts(text, MAX_OUTPUT_BYTES / 2)[0]}\n… (shortened)`;
  };

  await channel.sendMessage({
    text: `Code executed by ${userName}`,
    sync_type: "output_change",
    output_result: JSON.stringify({
      ...output,
      output: shorten(output.output),
      error: shorten(output.error),
    }),
    accepted_status: accepted,
    silent: true,
  });
}

/** Collects parts and returns { code, language } once a message completes the code, else null. */
export function createCodeReceiver() {
  let current = { id: null, parts: [] };

  return (message) => {
    if (message.sync_type !== "code_change" || message.code_content === undefined) return null;
    const language = message.code_language;
    if (!message.sync_id) return { code: message.code_content, language }; // sent by an older version

    // a newer change replaces an unfinished one
    if (current.id !== message.sync_id) current = { id: message.sync_id, parts: [] };
    current.parts[message.sync_part] = message.code_content;

    for (let i = 0; i < message.sync_parts; i++) {
      if (current.parts[i] === undefined) return null;
    }
    return { code: current.parts.join(""), language };
  };
}

/** The latest code per language in the channel's history, and the language used last. */
export function readCodeHistory(messages) {
  const receivers = new Map(); // one per sender, whose parts may be mixed with the other's
  const drafts = {};
  let language = null;

  for (const message of messages) {
    const sender = message.user?.id;
    if (!receivers.has(sender)) receivers.set(sender, createCodeReceiver());

    const change = receivers.get(sender)(message);
    if (!change) continue;
    language = change.language ?? language;
    drafts[language] = change.code;
  }
  return { drafts, language };
}
