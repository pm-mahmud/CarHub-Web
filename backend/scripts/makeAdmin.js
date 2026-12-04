// Usage: npm run make-admin -- someone@example.com
// Agei register kora ekta user ke admin banay. Hardcoded admin password ar nai.
import "dotenv/config";
import { connectTODatabase } from "../lib/db.js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run make-admin -- <email>");
  process.exit(1);
}

const db = await connectTODatabase();
const [result] = await db.query("UPDATE users SET role = 'admin' WHERE email = ?", [email]);
console.log(
  result.affectedRows
    ? `✅ ${email} is now an admin`
    : `❌ No user found with email ${email} — register first`,
);
await db.end();
