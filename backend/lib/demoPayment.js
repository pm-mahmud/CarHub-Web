import crypto from "crypto";

// ⚠️ DEMO payment — kono asol taka kate na, kono bank ba gateway e jay na.
// Shudhu input check kore ar ekta nokol transaction ID banay.
//
// Upay: Credit card, Debit card, Bank transfer (shob bank-bhittik).
// Test data:
//   Card 4242 4242 4242 4242  → success
//   Card 4000 0000 0000 0002  → declined by bank
//   Card 4000 0000 0000 9995  → insufficient funds
//   Bank transfer: bank + account holder + account number dewar por
//   demo confirmation e "Approve" → success, "Decline" → failed.
//   Internet banking er password kokhono neya hoy na.

export const METHODS = ["credit_card", "debit_card", "bank_transfer"];

export const BANKS = [
  "Dutch-Bangla Bank",
  "BRAC Bank",
  "The City Bank",
  "Eastern Bank",
  "Islami Bank Bangladesh",
  "Sonali Bank",
  "Prime Bank",
  "Mutual Trust Bank",
];

const digits = (v) => String(v || "").replace(/\D/g, "");

// Card number er standard checksum (Luhn) — typo dhorar jonno.
const luhn = (num) => {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
};

const cardBrand = (num) => {
  if (/^4/.test(num)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(num)) return "Mastercard";
  if (/^3[47]/.test(num)) return "Amex";
  return "Card";
};

/**
 * Payment info check kore.
 * Return: { error } (input bhul) | { declined, reason, ref } | { ok, ref }
 * ref = receipt e dekhanor moto (jemon "Visa Credit •••• 4242", "BRAC Bank •••• 6789")
 */
export const processDemoPayment = (method, info = {}) => {
  if (!METHODS.includes(method)) return { error: "Choose a payment method" };

  if (method === "credit_card" || method === "debit_card") {
    const num = digits(info.cardNumber);
    const name = String(info.cardName || "").trim();
    const cvc = digits(info.cvc);
    const [mm, yy] = String(info.expiry || "").split("/").map((s) => Number(s));

    if (name.length < 2) return { error: "Enter the name on the card" };
    if (num.length < 13 || num.length > 19 || !luhn(num)) return { error: "Card number is not valid" };
    if (!mm || mm < 1 || mm > 12 || yy === undefined || Number.isNaN(yy))
      return { error: "Expiry must be MM/YY" };
    const exp = new Date(2000 + yy, mm); // mash er porer din theke expire
    if (exp <= new Date()) return { error: "This card has expired" };
    if (cvc.length < 3 || cvc.length > 4) return { error: "CVC must be 3 or 4 digits" };

    const kind = method === "credit_card" ? "Credit" : "Debit";
    const ref = `${cardBrand(num)} ${kind} •••• ${num.slice(-4)}`;
    if (num === "4000000000000002") return { declined: true, reason: "Card declined by bank (demo)", ref };
    if (num === "4000000000009995") return { declined: true, reason: "Insufficient funds (demo)", ref };
    return { ok: true, ref };
  }

  // Bank transfer
  const bank = BANKS.find((b) => b === info.bank);
  const holder = String(info.accountName || "").trim();
  const account = digits(info.accountNumber);
  if (!bank) return { error: "Choose your bank" };
  if (holder.length < 2) return { error: "Enter the account holder's name" };
  if (account.length < 10 || account.length > 17) return { error: "Account number must be 10–17 digits" };
  if (typeof info.approved !== "boolean") return { error: "Bank confirmation missing" };

  const ref = `${bank} •••• ${account.slice(-4)}`;
  if (!info.approved) return { declined: true, reason: `Transfer declined at ${bank} (demo)`, ref };
  return { ok: true, ref };
};

export const newTransactionId = () =>
  `DEMO-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
