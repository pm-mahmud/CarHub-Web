// Chhoto in-memory rate limiter — password guess kore login kora atkay.
// Ek IP + email theke WINDOW er moddhe MAX bar bhul login hole kichukkhon block.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const attempts = new Map();

const keyOf = (req) => `${req.ip}|${String(req.body?.email || "").toLowerCase()}`;

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of attempts) if (v.reset < now) attempts.delete(k);
}, WINDOW_MS).unref();

export const loginLimiter = (req, res, next) => {
  const entry = attempts.get(keyOf(req));
  if (entry && entry.count >= MAX_ATTEMPTS && entry.reset > Date.now()) {
    const minutes = Math.ceil((entry.reset - Date.now()) / 60000);
    return res
      .status(429)
      .json({ message: `Too many failed attempts. Try again in ${minutes} minute(s).` });
  }
  next();
};

export const recordFailure = (req) => {
  const key = keyOf(req);
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset < now) attempts.set(key, { count: 1, reset: now + WINDOW_MS });
  else entry.count += 1;
};

export const clearFailures = (req) => attempts.delete(keyOf(req));
