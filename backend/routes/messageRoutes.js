import express from "express";
import { connectTODatabase } from "../lib/db.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { toId } from "../lib/validate.js";

const router = express.Router();
router.use(verifyToken);

const MAX_BODY = 2000;

// ================= POST /messages — send a message about a car =================
// Body: { carId, body, toUserId? }
//  - Buyer seller ke pathale toUserId lage na (seller nije theke hoy).
//  - Seller reply dile toUserId lage, ar shudhu shei user ke jei age message korche.
router.post("/", async (req, res, next) => {
  const carId = toId(req.body.carId);
  const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
  if (!carId) return res.status(400).json({ message: "Invalid car id" });
  if (!body || body.length > MAX_BODY)
    return res.status(400).json({ message: `Message must be 1-${MAX_BODY} characters` });

  try {
    const db = await connectTODatabase();
    const [[car]] = await db.query("SELECT user_id FROM cars WHERE id = ?", [carId]);
    if (!car) return res.status(404).json({ message: "Car not found" });

    const isSeller = car.user_id === req.userId;
    let receiverId;
    if (!isSeller) {
      receiverId = car.user_id;
    } else {
      receiverId = toId(req.body.toUserId);
      if (!receiverId || receiverId === req.userId)
        return res.status(400).json({ message: "Choose who to reply to" });
      const [[started]] = await db.query(
        "SELECT 1 AS ok FROM messages WHERE car_id = ? AND sender_id = ? AND receiver_id = ? LIMIT 1",
        [carId, receiverId, req.userId],
      );
      if (!started)
        return res
          .status(403)
          .json({ message: "You can only reply to people who messaged you" });
    }

    const [result] = await db.query(
      "INSERT INTO messages (car_id, sender_id, receiver_id, body) VALUES (?, ?, ?, ?)",
      [carId, req.userId, receiverId, body],
    );
    res.status(201).json({ id: result.insertId, message: "Message sent" });
  } catch (err) {
    next(err);
  }
});

// ================= GET /messages/conversations — my inbox =================
// Protita (gari + onno user) er jonno ekta conversation, shesh message ar unread count shoho.
router.get("/conversations", async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const me = req.userId;
    const [rows] = await db.query(
      `SELECT t.car_id, t.other_id, u.username AS other_name,
              c.name AS car_name, c.image AS car_image, c.user_id AS seller_id,
              m.body AS last_body, m.sender_id AS last_sender_id, m.created_at AS last_at,
              t.unread
       FROM (
         SELECT car_id,
                IF(sender_id = ?, receiver_id, sender_id) AS other_id,
                MAX(id) AS last_id,
                SUM(receiver_id = ? AND read_at IS NULL) AS unread
         FROM messages
         WHERE sender_id = ? OR receiver_id = ?
         GROUP BY car_id, other_id
       ) t
       JOIN messages m ON m.id = t.last_id
       JOIN users u ON u.id = t.other_id
       JOIN cars c ON c.id = t.car_id
       ORDER BY m.id DESC`,
      [me, me, me, me],
    );
    res.status(200).json(rows.map((r) => ({ ...r, unread: Number(r.unread) })));
  } catch (err) {
    next(err);
  }
});

// ================= GET /messages/unread-count — navbar badge =================
router.get("/unread-count", async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const [[{ count }]] = await db.query(
      "SELECT COUNT(*) AS count FROM messages WHERE receiver_id = ? AND read_at IS NULL",
      [req.userId],
    );
    res.status(200).json({ count: Number(count) });
  } catch (err) {
    next(err);
  }
});

// ================= GET /messages/thread?carId=&withUser= — one conversation =================
// withUser na dile (buyer er khetre) seller ke dhora hoy. Khulle message gula "read" hoye jay.
router.get("/thread", async (req, res, next) => {
  const carId = toId(req.query.carId);
  if (!carId) return res.status(400).json({ message: "Invalid car id" });

  try {
    const db = await connectTODatabase();
    const [[car]] = await db.query(
      `SELECT cars.id, cars.name, cars.image, cars.price, cars.sold, cars.user_id,
              users.username AS seller_name
       FROM cars JOIN users ON users.id = cars.user_id WHERE cars.id = ?`,
      [carId],
    );
    if (!car) return res.status(404).json({ message: "Car not found" });

    const otherId = toId(req.query.withUser) || car.user_id;
    if (otherId === req.userId)
      return res.status(400).json({ message: "You cannot message yourself" });
    // Duijon er ekjon-ke oboshshoi seller hote hobe.
    if (car.user_id !== req.userId && car.user_id !== otherId)
      return res.status(403).json({ message: "Not your conversation" });

    const [[other]] = await db.query("SELECT id, username FROM users WHERE id = ?", [otherId]);
    if (!other) return res.status(404).json({ message: "User not found" });

    const [messages] = await db.query(
      `SELECT id, sender_id, receiver_id, body, read_at, created_at
       FROM messages
       WHERE car_id = ?
         AND ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))
       ORDER BY id ASC`,
      [carId, req.userId, otherId, otherId, req.userId],
    );

    await db.query(
      `UPDATE messages SET read_at = NOW()
       WHERE car_id = ? AND sender_id = ? AND receiver_id = ? AND read_at IS NULL`,
      [carId, otherId, req.userId],
    );

    res.status(200).json({ car, other, messages });
  } catch (err) {
    next(err);
  }
});

export default router;
