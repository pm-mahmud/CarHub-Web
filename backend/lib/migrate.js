import bcrypt from "bcryptjs";
import { connectTODatabase } from "./db.js";

// Column na thakle add kore (MySQL e "ADD COLUMN IF NOT EXISTS" nai).
const addColumn = async (db, table, column, definition) => {
  const [rows] = await db.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column],
  );
  if (rows.length === 0) {
    await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    console.log(`  + added ${table}.${column}`);
  }
};

const addIndex = async (db, table, name, columns) => {
  const [rows] = await db.query(
    `SELECT 1 FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [table, name],
  );
  if (rows.length === 0) await db.query(`CREATE INDEX \`${name}\` ON \`${table}\` (${columns})`);
};

// Server start howar shomoy database ke latest structure e ane. Bar bar chalale o kono khoti nai.
export const migrate = async () => {
  const db = await connectTODatabase();

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      username VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

  await db.query(`
    CREATE TABLE IF NOT EXISTS cars (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      name VARCHAR(150) NOT NULL,
      model VARCHAR(100) NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      description TEXT NOT NULL,
      image VARCHAR(255) NOT NULL,
      sold BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);

  await db.query(`
    CREATE TABLE IF NOT EXISTS buys (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      car_id INT NOT NULL,
      purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE RESTRICT
    )`);

  // Gari er details (marketplace er moto filter korar jonno).
  await addColumn(db, "cars", "brand", "VARCHAR(60) NULL AFTER name");
  await addColumn(db, "cars", "year", "SMALLINT NULL AFTER model");
  await addColumn(db, "cars", "mileage", "INT NULL AFTER year");
  await addColumn(db, "cars", "fuel_type", "VARCHAR(20) NULL AFTER mileage");
  await addColumn(db, "cars", "transmission", "VARCHAR(20) NULL AFTER fuel_type");
  await addColumn(db, "cars", "body_type", "VARCHAR(30) NULL AFTER transmission");
  await addColumn(db, "cars", "car_condition", "VARCHAR(20) NULL AFTER body_type");
  await addColumn(db, "cars", "color", "VARCHAR(30) NULL AFTER car_condition");
  await addColumn(db, "cars", "location", "VARCHAR(80) NULL AFTER color");
  await addColumn(db, "cars", "featured", "BOOLEAN NOT NULL DEFAULT FALSE AFTER sold");
  await addIndex(db, "cars", "idx_cars_sold_created", "sold, created_at");
  await addIndex(db, "cars", "idx_cars_brand", "brand");

  await db.query(`
    CREATE TABLE IF NOT EXISTS car_images (
      id INT PRIMARY KEY AUTO_INCREMENT,
      car_id INT NOT NULL,
      filename VARCHAR(255) NOT NULL,
      position INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_car_images_car (car_id, position),
      FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE
    )`);

  await db.query(`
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
      FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
    )`);

  // Purono gari gulor cover image car_images e copy kori (ekbar-i hobe).
  await db.query(`
    INSERT INTO car_images (car_id, filename, position)
    SELECT c.id, c.image, 0 FROM cars c
    WHERE c.image IS NOT NULL AND c.image <> ''
      AND NOT EXISTS (SELECT 1 FROM car_images ci WHERE ci.car_id = c.id)`);

  // Email verification + OTP code.
  // Purono user ra already verified dhora hobe (DEFAULT TRUE diye add, tarpor notun der jonno FALSE).
  await addColumn(db, "users", "email_verified", "BOOLEAN NOT NULL DEFAULT TRUE AFTER role");
  await db.query("ALTER TABLE users ALTER COLUMN email_verified SET DEFAULT FALSE");
  await db.query(`
    CREATE TABLE IF NOT EXISTS otp_codes (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      purpose ENUM('verify', 'reset', 'admin_login') NOT NULL,
      code_hash CHAR(64) NOT NULL,
      attempts TINYINT NOT NULL DEFAULT 0,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_otp_user (user_id, purpose),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
  await db.query("DELETE FROM otp_codes WHERE expires_at < NOW() - INTERVAL 1 DAY");

  // Cart — ekjon user er cart e ekta gari ekbar-i thakbe.
  await db.query(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      car_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_cart_user_car (user_id, car_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE
    )`);

  // Order + demo payment. Card number kokhono save hoy na — shudhu shesh 4 digit.
  await db.query(`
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
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
  // Gari pore delete holeo receipt e nam/dam thake — tai snapshot rakhi.
  await db.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INT PRIMARY KEY AUTO_INCREMENT,
      order_id INT NOT NULL,
      car_id INT NULL,
      car_name VARCHAR(150) NOT NULL,
      car_image VARCHAR(255) NULL,
      seller_id INT NULL,
      price DECIMAL(10,2) NOT NULL,
      INDEX idx_order_items_car (car_id),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE SET NULL,
      FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE SET NULL
    )`);

  await ensureAdmin(db);
};

// .env er ADMIN_EMAIL / ADMIN_PASSWORD diye admin account banay (na thakle).
// Account age theke thakle password bodlay na — shudhu role "admin" kore dey.
const ensureAdmin = async (db) => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  const [rows] = await db.query("SELECT id, role FROM users WHERE email = ?", [email]);
  if (rows.length === 0) {
    const hash = await bcrypt.hash(password, 10);
    await db.query(
      "INSERT INTO users (username, email, password, role, email_verified) VALUES (?, ?, ?, 'admin', TRUE)",
      [process.env.ADMIN_NAME || "CarHub Admin", email, hash],
    );
    console.log(`  + admin account created: ${email}`);
  } else if (rows[0].role !== "admin") {
    await db.query("UPDATE users SET role = 'admin' WHERE id = ?", [rows[0].id]);
    console.log(`  + ${email} promoted to admin`);
  }
};
