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

## Setup

### 1. Database

-- CARHUB PROJECT - COMPLETE DATABASE SQL WITH COMMENTS
-- Database: MySQL

-- Create database if it does not exist
CREATE DATABASE IF NOT EXISTS carhub;

-- Select CarHub database
USE carhub;

### 1. USERS TABLE

Store user and admin information

CREATE TABLE IF NOT EXISTS users (
id INT PRIMARY KEY AUTO_INCREMENT,
username VARCHAR(100) NOT NULL,
email VARCHAR(255) NOT NULL UNIQUE,
password VARCHAR(255) NOT NULL,
role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
email_verified BOOLEAN NOT NULL DEFAULT FALSE,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

### 2. CARS TABLE

-- Store car information posted by sellers

CREATE TABLE IF NOT EXISTS cars (
id INT PRIMARY KEY AUTO_INCREMENT,
user_id INT NOT NULL,
name VARCHAR(150) NOT NULL,
brand VARCHAR(60),
model VARCHAR(100) NOT NULL,
year SMALLINT,
mileage INT,
fuel_type VARCHAR(20),
transmission VARCHAR(20),
body_type VARCHAR(30),
car_condition VARCHAR(20),
color VARCHAR(30),
location VARCHAR(80),
price DECIMAL(10,2) NOT NULL,
description TEXT NOT NULL,
image VARCHAR(255) NOT NULL,
sold BOOLEAN NOT NULL DEFAULT FALSE,
featured BOOLEAN NOT NULL DEFAULT FALSE,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Connect car with its seller
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE

);

### 3. BUYS TABLE

-- Store car purchase information

CREATE TABLE IF NOT EXISTS buys (
id INT PRIMARY KEY AUTO_INCREMENT,
user_id INT NOT NULL,
car_id INT NOT NULL,
purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Connect purchase with buyer
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    -- Connect purchase with car
    FOREIGN KEY (car_id)
    REFERENCES cars(id)
    ON DELETE RESTRICT

);

### 4. CAR_IMAGES TABLE

-- Store multiple images of cars

CREATE TABLE IF NOT EXISTS car_images (
id INT PRIMARY KEY AUTO_INCREMENT,
car_id INT NOT NULL,
filename VARCHAR(255) NOT NULL,
position INT NOT NULL DEFAULT 0,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_car_images_car (car_id, position),

    FOREIGN KEY (car_id)
    REFERENCES cars(id)
    ON DELETE CASCADE

);

### 5. MESSAGES TABLE

-- Store buyer and seller messages

CREATE TABLE IF NOT EXISTS messages (
id INT PRIMARY KEY AUTO_INCREMENT,
car_id INT NOT NULL,
sender_id INT NOT NULL,
receiver_id INT NOT NULL,
body TEXT NOT NULL,
read_at TIMESTAMP NULL DEFAULT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_messages_receiver (receiver_id, read_at),
    INDEX idx_messages_thread (car_id, sender_id, receiver_id),

    FOREIGN KEY (car_id)
    REFERENCES cars(id)
    ON DELETE CASCADE,

    FOREIGN KEY (sender_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    FOREIGN KEY (receiver_id)
    REFERENCES users(id)
    ON DELETE CASCADE

);

### 6. OTP_CODES TABLE

-- Store OTP verification information

CREATE TABLE IF NOT EXISTS otp_codes (
id INT PRIMARY KEY AUTO_INCREMENT,
user_id INT NOT NULL,
purpose ENUM('verify', 'reset', 'admin_login') NOT NULL,
code_hash CHAR(64) NOT NULL,
attempts TINYINT NOT NULL DEFAULT 0,
expires_at DATETIME NOT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_otp_user (user_id, purpose),

    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE

);

### 7. CART_ITEMS TABLE

-- Store cars added to shopping cart

CREATE TABLE IF NOT EXISTS cart_items (
id INT PRIMARY KEY AUTO_INCREMENT,
user_id INT NOT NULL,
car_id INT NOT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Prevent duplicate car in the same user's cart
    UNIQUE KEY uq_cart_user_car (user_id, car_id),

    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    FOREIGN KEY (car_id)
    REFERENCES cars(id)
    ON DELETE CASCADE

);

### 8. ORDERS TABLE

-- Store order and payment information

CREATE TABLE IF NOT EXISTS orders (
id INT PRIMARY KEY AUTO_INCREMENT,
user_id INT NOT NULL,
total DECIMAL(14,2) NOT NULL,
status ENUM('paid', 'failed') NOT NULL,
payment_method VARCHAR(20) NOT NULL,
payment_ref VARCHAR(40) NULL,
transaction_id VARCHAR(40) NULL,
failure_reason VARCHAR(120) NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_orders_user (user_id, created_at),

    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE

);

### 9. ORDER_ITEMS TABLE

-- Store individual items in an order

CREATE TABLE IF NOT EXISTS order_items (
id INT PRIMARY KEY AUTO_INCREMENT,
order_id INT NOT NULL,
car_id INT NULL,
car_name VARCHAR(150) NOT NULL,
car_image VARCHAR(255) NULL,
seller_id INT NULL,
price DECIMAL(10,2) NOT NULL,

    INDEX idx_order_items_car (car_id),

    FOREIGN KEY (order_id)
    REFERENCES orders(id)
    ON DELETE CASCADE,

    FOREIGN KEY (car_id)
    REFERENCES cars(id)
    ON DELETE SET NULL,

    FOREIGN KEY (seller_id)
    REFERENCES users(id)
    ON DELETE SET NULL

);

## 10. ALTER TABLE COMMANDS

-- Modify existing table structure
-- Run only if the columns do not already exist

-- Add created_at to old users table if missing
-- ALTER TABLE users
-- ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Add purchased_at to old buys table if missing
-- ALTER TABLE buys
-- ADD COLUMN purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

## 11. CREATE INDEXES

-- Improve database searching performance

CREATE INDEX idx_cars_sold_created
ON cars(sold, created_at);

CREATE INDEX idx_cars_brand
ON cars(brand);

## 12. INSERT DATA

-- Add a sample user
-- =====================================================

-- Example only; password should be a secure hash
-- INSERT INTO users (username, email, password, role)
-- VALUES ('Test User', 'test@example.com', 'hashed_password', 'user');

## 13. SELECT COMMANDS

-- Retrieve data from database

-- Display all users
SELECT \* FROM users;

-- Display all cars
SELECT \* FROM cars;

-- Display all purchases
SELECT \* FROM buys;

-- Find a user by ID
SELECT \* FROM users WHERE id = 1;

-- Display only username and email
SELECT username, email FROM users;

## 14. UPDATE COMMAND

-- Update existing information

-- Example: Change a user's role
-- UPDATE users
-- SET role = 'admin'
-- WHERE id = 1;

## 15. DELETE COMMAND

-- Delete a particular user

-- Example only
-- DELETE FROM users WHERE id = 1;

## 16. JOIN QUERIES

-- Retrieve information from related tables

-- Display cars with seller names
SELECT
cars.id,
cars.name,
cars.brand,
cars.price,
users.username AS seller_name
FROM cars
INNER JOIN users
ON cars.user_id = users.id;

-- Display purchase information with buyer and car
SELECT
buys.id,
users.username,
cars.name,
buys.purchased_at
FROM buys
INNER JOIN users
ON buys.user_id = users.id
INNER JOIN cars
ON buys.car_id = cars.id;

## 17. AGGREGATE FUNCTIONS

-- Perform calculations on database records

-- Count total users
SELECT COUNT(\*) AS total_users FROM users;

-- Count total cars
SELECT COUNT(\*) AS total_cars FROM cars;

-- Calculate average car price
SELECT AVG(price) AS average_price FROM cars;

-- Find highest car price
SELECT MAX(price) AS highest_price FROM cars;

-- Find lowest car price
SELECT MIN(price) AS lowest_price FROM cars;

-- Calculate total paid orders
SELECT SUM(total) AS total_sales
FROM orders
WHERE status = 'paid';

## 18. DATABASE STRUCTURE CHECKING

-- Inspect tables and their columns

-- Display all tables
SHOW TABLES;

-- Check users table structure
DESCRIBE users;

-- Check cars table structure
DESCRIBE cars;

-- Check buys table structure
DESCRIBE buys;

-- Check messages table structure
DESCRIBE messages;

-- Check orders table structure
DESCRIBE orders;

## 19. DATA MIGRATION

-- Copy old car images to car_images table
-- Avoid duplicate image records

INSERT INTO car_images (car_id, filename, position)
SELECT c.id, c.image, 0
FROM cars c
WHERE c.image IS NOT NULL
AND c.image <> ''
AND NOT EXISTS (
SELECT 1
FROM car_images ci
WHERE ci.car_id = c.id
);

## 20. DELETE EXPIRED OTP RECORDS

-- Remove OTP records expired for more than one day

DELETE FROM otp_codes
WHERE expires_at < NOW() - INTERVAL 1 DAY;

###### END OF CARHUB DATABASE SQL
