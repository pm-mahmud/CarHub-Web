import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { connectTODatabase } from "../lib/db.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { loginLimiter, recordFailure, clearFailures } from "../middleware/rateLimit.js";
import { issueOtp, checkOtp } from "../lib/otp.js";
import {
  validateLogin,
  validateRegister,
  PASSWORD_RE,
  PASSWORD_HINT,
} from "../lib/validate.js";

const router = express.Router();

// ADMIN_LOGIN_OTP=false dile admin login e OTP lagbe na (default: lagbe).
const adminOtpOn = () => process.env.ADMIN_LOGIN_OTP !== "false";

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_KEY, { expiresIn: "8h" });

const sessionPayload = (user, message = "Login successful") => ({
  message,
  token: signToken(user),
  id: user.id,
  name: user.username,
  email: user.email,
  role: user.role,
});

const normEmail = (v) => (typeof v === "string" ? v.trim().toLowerCase() : "");

const findUser = async (email) => {
  const db = await connectTODatabase();
  const [[user]] = await db.query(
    "SELECT id, username, email, password, role, email_verified FROM users WHERE email = ?",
    [email],
  );
  return user || null;
};

// Email + password check. Thik thakle user, na hole null.
const checkCredentials = async (email, password) => {
  const user = await findUser(email);
  // User na thakleo bcrypt chalai — jate response time dekhe email guess kora na jay.
  const hash = user?.password || "$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv";
  const ok = await bcrypt.compare(password, hash);
  return ok && user ? user : null;
};

// ===================== Signup → email e OTP =====================
router.post("/register", async (req, res, next) => {
  const { value, error } = validateRegister(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
    const db = await connectTODatabase();
    const existing = await findUser(value.email);
    if (existing?.email_verified)
      return res.status(409).json({ message: "This email is already registered" });

    const hashedPassword = await bcrypt.hash(value.password, 10);
    let user;
    if (existing) {
      // Age register korechilo kintu verify kore nai — notun tottho diye update kori.
      await db.query("UPDATE users SET username = ?, password = ? WHERE id = ?", [
        value.username,
        hashedPassword,
        existing.id,
      ]);
      user = { ...existing, username: value.username };
    } else {
      const [result] = await db.query(
        "INSERT INTO users (username, email, password, role, email_verified) VALUES (?, ?, ?, 'user', FALSE)",
        [value.username, value.email, hashedPassword],
      );
      user = { id: result.insertId, username: value.username, email: value.email };
    }

    try {
      await issueOtp(user, "verify");
    } catch (err) {
      if (err.status !== 429) throw err; // cooldown hole age pathano code-i kaj korbe
    }
    res.status(201).json({
      message: "We sent a 6-digit code to your email",
      needsVerification: true,
      email: value.email,
    });
  } catch (err) {
    next(err);
  }
});

// ===================== Verify email with OTP → logged in =====================
router.post("/verify-email", loginLimiter, async (req, res, next) => {
  const email = normEmail(req.body.email);
  try {
    const user = await findUser(email);
    if (!user) {
      recordFailure(req);
      return res.status(400).json({ message: "Code expired. Please request a new one." });
    }
    if (user.email_verified) return res.status(400).json({ message: "Email already verified. Please log in." });

    await checkOtp(user.id, "verify", req.body.code);
    const db = await connectTODatabase();
    await db.query("UPDATE users SET email_verified = TRUE WHERE id = ?", [user.id]);
    clearFailures(req);
    res.status(200).json(sessionPayload(user, "Email verified"));
  } catch (err) {
    if (err.status === 400) recordFailure(req);
    next(err);
  }
});

// ===================== Resend a code =====================
// purpose: verify | reset | admin_login. Email ache kina bole dei na (privacy).
router.post("/resend-otp", async (req, res, next) => {
  const email = normEmail(req.body.email);
  const purpose = req.body.purpose;
  if (!["verify", "reset", "admin_login"].includes(purpose))
    return res.status(400).json({ message: "Invalid request" });
  try {
    const user = await findUser(email);
    const allowed =
      user &&
      ((purpose === "verify" && !user.email_verified) ||
        purpose === "reset" ||
        (purpose === "admin_login" && user.role === "admin"));
    if (allowed) await issueOtp(user, purpose);
    res.status(200).json({ message: "If the account exists, a new code has been sent" });
  } catch (err) {
    next(err);
  }
});

// ===================== User login =====================
router.post("/login", loginLimiter, async (req, res, next) => {
  const { value, error } = validateLogin(req.body);
  if (error) return res.status(400).json({ message: error });
  try {
    const user = await checkCredentials(value.email, value.password);
    if (!user) {
      recordFailure(req);
      return res.status(401).json({ message: "Wrong email or password" });
    }
    clearFailures(req);
    if (!user.email_verified) {
      try {
        await issueOtp(user, "verify");
      } catch (err) {
        if (err.status !== 429) throw err;
      }
      return res.status(403).json({
        message: "Please verify your email first. We sent you a code.",
        needsVerification: true,
        email: user.email,
      });
    }
    res.status(200).json(sessionPayload(user));
  } catch (err) {
    next(err);
  }
});

// ===================== Forgot password → email e OTP =====================
router.post("/forgot-password", async (req, res, next) => {
  const email = normEmail(req.body.email);
  if (!email) return res.status(400).json({ message: "Email is required" });
  try {
    const user = await findUser(email);
    if (user) {
      try {
        await issueOtp(user, "reset");
      } catch (err) {
        if (err.status !== 429) throw err; // cooldown — age pathano code-i kaj korbe
      }
    }
    // User na thakleo same uttor — jate keu email list guess korte na pare.
    res.status(200).json({ message: "If this email is registered, we sent a reset code" });
  } catch (err) {
    next(err);
  }
});

// ===================== Reset password with OTP =====================
router.post("/reset-password", loginLimiter, async (req, res, next) => {
  const email = normEmail(req.body.email);
  const { code, newPassword } = req.body;
  if (typeof newPassword !== "string" || !PASSWORD_RE.test(newPassword))
    return res.status(400).json({ message: PASSWORD_HINT });
  try {
    const user = await findUser(email);
    if (!user) {
      recordFailure(req);
      return res.status(400).json({ message: "Code expired. Please request a new one." });
    }
    await checkOtp(user.id, "reset", code);
    const db = await connectTODatabase();
    const hash = await bcrypt.hash(newPassword, 10);
    // Reset korle email o verified dhora hoy (code ta oi email e giyechilo).
    await db.query("UPDATE users SET password = ?, email_verified = TRUE WHERE id = ?", [
      hash,
      user.id,
    ]);
    clearFailures(req);
    res.status(200).json({ message: "Password reset. You can log in now." });
  } catch (err) {
    if (err.status === 400) recordFailure(req);
    next(err);
  }
});

// ===================== Admin login — step 1: password =====================
router.post("/admin/login", loginLimiter, async (req, res, next) => {
  const { value, error } = validateLogin(req.body);
  if (error) return res.status(400).json({ message: error });
  try {
    const user = await checkCredentials(value.email, value.password);
    if (!user || user.role !== "admin") {
      recordFailure(req);
      return res.status(401).json({ message: "Invalid admin credentials" });
    }
    clearFailures(req);
    if (!adminOtpOn()) return res.status(200).json(sessionPayload(user));

    try {
      await issueOtp(user, "admin_login");
    } catch (err) {
      if (err.status !== 429) throw err;
    }
    res.status(200).json({
      otpRequired: true,
      email: user.email,
      message: "We sent a 6-digit code to your email",
    });
  } catch (err) {
    next(err);
  }
});

// ===================== Admin login — step 2: OTP =====================
router.post("/admin/verify", loginLimiter, async (req, res, next) => {
  const email = normEmail(req.body.email);
  try {
    const user = await findUser(email);
    if (!user || user.role !== "admin") {
      recordFailure(req);
      return res.status(401).json({ message: "Invalid admin credentials" });
    }
    await checkOtp(user.id, "admin_login", req.body.code);
    clearFailures(req);
    res.status(200).json(sessionPayload(user));
  } catch (err) {
    if (err.status === 400) recordFailure(req);
    next(err);
  }
});

// ===================== Logged-in user info =====================
const me = async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const [rows] = await db.query(
      "SELECT id, username, email, role, email_verified, created_at FROM users WHERE id = ?",
      [req.userId],
    );
    if (rows.length === 0) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
};
router.get("/me", verifyToken, me);
router.get("/home", verifyToken, me); // purono path

// ===================== Update name =====================
router.put("/profile", verifyToken, async (req, res, next) => {
  const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
  if (username.length < 2 || username.length > 100)
    return res.status(400).json({ message: "Name must be 2-100 characters" });
  try {
    const db = await connectTODatabase();
    await db.query("UPDATE users SET username = ? WHERE id = ?", [username, req.userId]);
    res.status(200).json({ message: "Profile updated", name: username });
  } catch (err) {
    next(err);
  }
});

// ===================== Change password (logged in) =====================
router.put("/password", verifyToken, async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== "string" || typeof newPassword !== "string")
    return res.status(400).json({ message: "Current and new password are required" });
  if (!PASSWORD_RE.test(newPassword)) return res.status(400).json({ message: PASSWORD_HINT });
  try {
    const db = await connectTODatabase();
    const [[user]] = await db.query("SELECT password FROM users WHERE id = ?", [req.userId]);
    if (!user || !(await bcrypt.compare(currentPassword, user.password)))
      return res.status(400).json({ message: "Current password is wrong" });
    const hash = await bcrypt.hash(newPassword, 10);
    await db.query("UPDATE users SET password = ? WHERE id = ?", [hash, req.userId]);
    res.status(200).json({ message: "Password changed" });
  } catch (err) {
    next(err);
  }
});

export default router;
