# CarHub

A car buy & sell marketplace for Bangladesh. Users list cars with photos, browse with
filters, chat with sellers and buy. Admins manage everything from a separate admin panel.

Built with React + Vite + Tailwind CSS (frontend) and Node.js + Express + MySQL (backend).

## Features

**Website**
- Home page with search, browse by body type, featured cars, brands and latest arrivals.
- Browse page with filters: brand, body type, price, year, fuel, transmission, condition,
  location, featured — all kept in the URL so results can be shared.
- Car details with photo gallery, full specs, seller card and similar cars.
- Sell a car with up to 8 photos (drag & drop), edit or delete it until it's sold.
- Buyer ↔ seller messaging with unread badge.
- My account: listings, purchases, change name and password.
- Prices in Taka (৳) with lakh/crore formatting. Mobile friendly.

**Admin panel** (`/admin`, separate login at `/admin/login`)
- Dashboard: totals, sales value, inventory value, cars by brand, recent sales and listings.
- Cars: search, filter by status, add, edit any car, mark featured / sold, delete.
- Users: search, make or remove admin, delete user (with all their data).
- Sales: every purchase with buyer and seller.

**Security**
- Passwords hashed with bcrypt, JWT login (8 hours).
- Email OTP (6-digit, expires in 10 min, 5 tries, 60 s resend cooldown) for:
  signup email verification, forgot password, and admin login (2-step).
- Separate admin login that only accepts admin accounts.
- Admin role is re-checked in the database on every admin request — removing someone's
  admin role takes effect immediately.
- Login rate limit (8 failed tries → 15 minutes block).
- Input validation, image-only uploads (5 MB max), owner checks on edit/delete.

## Setup

### 1. Database

Create an empty MySQL database — the backend creates all tables itself on startup:

```sql
CREATE DATABASE carhub;
```

### 2. Backend

```bash
cd backend
cp .env.example .env     # fill in DB_*, JWT_KEY and ADMIN_*
npm install
npm run dev              # or: npm start
npm run seed             # optional: adds 16 demo cars (Bangladesh market) with photos
```

Generate a `JWT_KEY` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL` in `frontend/.env` if the backend is not on `http://localhost:3006`.

### Email (OTP)

Set `SMTP_USER` and `SMTP_PASS` in `backend/.env` to send real emails. For Gmail, turn on
2-Step Verification and create an App Password at https://myaccount.google.com/apppasswords.
If they are empty, OTP codes are printed in the backend terminal instead (handy for testing).
Set `ADMIN_LOGIN_OTP=false` to skip the admin email code.

### Admin account

On startup the backend creates an admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in
`backend/.env` (only if that email doesn't exist yet). Log in at `/admin/login`.
You can also promote any registered user:

```bash
npm run make-admin -- someone@example.com
```

Change the admin password after the first login (Account → Settings).

## Credits

Demo car photos are from [Unsplash](https://unsplash.com) (Unsplash License) and
[Wikimedia Commons](https://commons.wikimedia.org) (CC BY-SA 4.0 / CC0). Authors and licences for
every image are listed in [backend/seed/CREDITS.md](backend/seed/CREDITS.md).
Demo prices are approximate reconditioned-market prices in Bangladesh (late 2026), not quotes.

Made by Redwan Hussan & Pavel Mahmud Raj — CSE, North East University Bangladesh.
