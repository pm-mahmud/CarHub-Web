import nodemailer from "nodemailer";

// SMTP_USER / SMTP_PASS (.env) thakle asol email jay (Gmail App Password diye).
// Na thakle code ta shudhu server er terminal e print hoy — local test er jonno.
let transporter = null;
const configured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT) || 465,
      secure: (Number(process.env.SMTP_PORT) || 465) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
};

const SUBJECTS = {
  verify: "Verify your CarHub email",
  reset: "Reset your CarHub password",
  admin_login: "Your CarHub admin login code",
};
const LINES = {
  verify: "Use this code to verify your email and activate your CarHub account.",
  reset: "Use this code to reset your CarHub password. If you didn't ask for this, you can ignore this email.",
  admin_login: "Use this code to finish signing in to the CarHub admin panel. If this wasn't you, change your password now.",
};

const html = (name, code, purpose) => `
<div style="font-family:Arial,sans-serif;background:#fff8e1;padding:32px">
  <div style="max-width:480px;margin:auto;background:#ffffff;border:1px solid #e9d8a6;border-radius:16px;padding:32px">
    <h2 style="margin:0 0 4px;color:#0f172a">Car<span style="color:#2563eb">Hub</span></h2>
    <p style="color:#334155">Hi ${name || "there"},</p>
    <p style="color:#334155">${LINES[purpose]}</p>
    <p style="font-size:32px;letter-spacing:10px;font-weight:bold;color:#0f172a;background:#fffdf6;
      border:1px dashed #c9a227;border-radius:12px;text-align:center;padding:16px;margin:24px 0">${code}</p>
    <p style="color:#64748b;font-size:13px">This code expires in 10 minutes. Never share it with anyone.</p>
  </div>
</div>`;

export const sendOtpEmail = async ({ to, name, code, purpose }) => {
  if (!configured()) {
    console.log(`\n📧 [DEV] OTP for ${to} (${purpose}): ${code}  — set SMTP_USER/SMTP_PASS to send real email\n`);
    return;
  }
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM || `CarHub <${process.env.SMTP_USER}>`,
    to,
    subject: SUBJECTS[purpose],
    text: `${LINES[purpose]}\n\nYour code: ${code}\n\nIt expires in 10 minutes.`,
    html: html(name, code, purpose),
  });
};
