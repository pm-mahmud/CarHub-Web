import crypto from "crypto";
import { connectTODatabase } from "./db.js";
import { sendOtpEmail } from "./mailer.js";
import { httpError } from "./carService.js";

const TTL_MIN = 10; // code koto minute valid
const MAX_ATTEMPTS = 5; // koto bar bhul dewa jabe
const COOLDOWN_SEC = 60; // abar pathanor age opekkha

// Code database e plain na rekhe hash kore rakhi.
const hash = (code) =>
  crypto.createHmac("sha256", process.env.JWT_KEY).update(String(code)).digest("hex");

// Notun OTP banay ar email kore. purpose: verify | reset | admin_login
export const issueOtp = async (user, purpose) => {
  const db = await connectTODatabase();
  const [[last]] = await db.query(
    `SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age FROM otp_codes
     WHERE user_id = ? AND purpose = ? ORDER BY id DESC LIMIT 1`,
    [user.id, purpose],
  );
  if (last && last.age < COOLDOWN_SEC) {
    throw httpError(429, `Please wait ${COOLDOWN_SEC - last.age}s before requesting a new code`);
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await db.query("DELETE FROM otp_codes WHERE user_id = ? AND purpose = ?", [user.id, purpose]);
  await db.query(
    `INSERT INTO otp_codes (user_id, purpose, code_hash, expires_at)
     VALUES (?, ?, ?, NOW() + INTERVAL ? MINUTE)`,
    [user.id, purpose, hash(code), TTL_MIN],
  );
  await sendOtpEmail({ to: user.email, name: user.username, code, purpose });
};

// Code thik hole true (ar code ta muche fele), na hole error throw kore.
export const checkOtp = async (userId, purpose, code) => {
  const db = await connectTODatabase();
  const [[row]] = await db.query(
    `SELECT id, code_hash, attempts, expires_at < NOW() AS expired FROM otp_codes
     WHERE user_id = ? AND purpose = ? ORDER BY id DESC LIMIT 1`,
    [userId, purpose],
  );
  if (!row || row.expired) throw httpError(400, "Code expired. Please request a new one.");
  if (row.attempts >= MAX_ATTEMPTS)
    throw httpError(429, "Too many wrong attempts. Please request a new code.");

  const given = Buffer.from(hash(String(code || "").trim()));
  const ok =
    given.length === row.code_hash.length &&
    crypto.timingSafeEqual(given, Buffer.from(row.code_hash));
  if (!ok) {
    await db.query("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?", [row.id]);
    const left = MAX_ATTEMPTS - row.attempts - 1;
    throw httpError(400, left > 0 ? `Wrong code. ${left} attempt(s) left.` : "Wrong code. Please request a new one.");
  }
  await db.query("DELETE FROM otp_codes WHERE id = ?", [row.id]);
  return true;
};
