function describeWait(seconds) {
  if (seconds < 120) return `${seconds} seconds`;
  if (seconds < 120 * 60) return `${Math.ceil(seconds / 60)} minutes`;
  return `${Math.ceil(seconds / 3600)} hours`;
}

// Per-user, in-memory limit. Use after protectRoute. Counts reset when the server restarts.
export const rateLimit = ({ max, windowMs }) => {
  const hits = new Map();

  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, entry] of hits) if (entry.start <= cutoff) hits.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.user.clerkId;
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || now - entry.start >= windowMs) {
      entry = { start: now, count: 0 };
      hits.set(key, entry);
    }

    if (++entry.count > max) {
      const seconds = Math.ceil((entry.start + windowMs - now) / 1000);
      const wait = describeWait(seconds);
      res.set("Retry-After", String(seconds));
      return res.status(429).json({ success: false, error: `Too many requests. Try again in ${wait}.` });
    }
    next();
  };
};
