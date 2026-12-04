const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
export const PASSWORD_HINT =
  "Password must be at least 8 characters with uppercase, lowercase and a number";

// Gari er option gula — frontend o eki list use kore (GET /cars/meta theke pay).
export const OPTIONS = {
  fuel_type: ["Petrol", "Diesel", "Hybrid", "Electric", "CNG"],
  transmission: ["Automatic", "Manual"],
  body_type: ["Sedan", "SUV", "Hatchback", "Coupe", "Wagon", "Convertible", "Pickup", "Microbus"],
  car_condition: ["New", "Reconditioned", "Used"],
};

const str = (v) => (typeof v === "string" ? v.trim() : "");

export const validateRegister = (body) => {
  const username = str(body.username);
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (username.length < 2 || username.length > 100)
    return { error: "Name must be 2-100 characters" };
  if (!EMAIL_RE.test(email) || email.length > 255) return { error: "Invalid email address" };
  if (!PASSWORD_RE.test(password)) return { error: PASSWORD_HINT };

  return { value: { username, email, password } };
};

export const validateLogin = (body) => {
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) return { error: "Email and password are required" };
  return { value: { email, password } };
};

const THIS_YEAR = new Date().getFullYear();

// Protiti field er niyom. required = notun gari post korar shomoy lagbei.
const CAR_RULES = {
  name: { required: true, text: 150 },
  brand: { required: true, text: 60 },
  model: { required: true, text: 100 },
  year: { required: true, int: [1950, THIS_YEAR + 1] },
  price: { required: true, num: [1, 99_999_999] },
  mileage: { int: [0, 2_000_000] },
  fuel_type: { required: true, oneOf: OPTIONS.fuel_type },
  transmission: { required: true, oneOf: OPTIONS.transmission },
  body_type: { required: true, oneOf: OPTIONS.body_type },
  car_condition: { required: true, oneOf: OPTIONS.car_condition },
  color: { text: 30 },
  location: { required: true, text: 80 },
  description: { required: true, text: 5000 },
};

const LABELS = {
  name: "Title",
  fuel_type: "Fuel type",
  body_type: "Body type",
  car_condition: "Condition",
};
const label = (k) => LABELS[k] || k[0].toUpperCase() + k.slice(1);

// partial = true hole (edit er shomoy) shudhu je field gula dewa ache segula check hobe.
export const validateCar = (body, { partial = false } = {}) => {
  const out = {};
  for (const [key, rule] of Object.entries(CAR_RULES)) {
    const raw = body[key];
    const given = raw !== undefined && raw !== null && String(raw).trim() !== "";
    if (!given) {
      if (rule.required && !partial) return { error: `${label(key)} is required` };
      if (!rule.required && !partial) out[key] = null;
      continue;
    }

    if (rule.text) {
      const v = str(String(raw));
      if (v.length > rule.text) return { error: `${label(key)} is too long (max ${rule.text})` };
      out[key] = v;
    } else if (rule.int || rule.num) {
      const [min, max] = rule.int || rule.num;
      const v = Number(raw);
      if (!Number.isFinite(v) || (rule.int && !Number.isInteger(v)) || v < min || v > max)
        return { error: `${label(key)} must be between ${min} and ${max}` };
      out[key] = v;
    } else if (rule.oneOf) {
      const v = rule.oneOf.find((o) => o.toLowerCase() === str(String(raw)).toLowerCase());
      if (!v) return { error: `${label(key)} must be one of: ${rule.oneOf.join(", ")}` };
      out[key] = v;
    }
  }
  return { value: out };
};

export const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};
