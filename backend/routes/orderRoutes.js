import express from "express";
import { connectTODatabase } from "../lib/db.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { toId } from "../lib/validate.js";
import { processDemoPayment, newTransactionId } from "../lib/demoPayment.js";
import { httpError } from "../lib/carService.js";

const router = express.Router();
router.use(verifyToken);

const getOrder = async (db, orderId) => {
  const [[order]] = await db.query(
    `SELECT o.*, u.username, u.email FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`,
    [orderId],
  );
  if (!order) return null;
  const [items] = await db.query(
    `SELECT oi.car_id, oi.car_name, oi.car_image, oi.price, s.username AS seller
     FROM order_items oi LEFT JOIN users s ON s.id = oi.seller_id
     WHERE oi.order_id = ? ORDER BY oi.id`,
    [orderId],
  );
  return { ...order, items };
};

// ================= POST /orders/checkout — demo payment =================
// Body: { carIds?: number[], method: "credit_card"|"debit_card"|"bank_transfer", payment: {...} }
// carIds na dile cart er shob available gari kena hoy. "Buy now" e ekta carId pathay.
router.post("/checkout", async (req, res, next) => {
  const pay = processDemoPayment(req.body.method, req.body.payment);
  if (pay.error) return res.status(400).json({ message: pay.error });

  const db = await connectTODatabase();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    let carIds = Array.isArray(req.body.carIds) ? req.body.carIds.map(toId).filter(Boolean) : [];
    const fromCart = carIds.length === 0;
    if (fromCart) {
      const [rows] = await conn.query("SELECT car_id FROM cart_items WHERE user_id = ?", [req.userId]);
      carIds = rows.map((r) => r.car_id);
    }
    carIds = [...new Set(carIds)].slice(0, 20);
    if (carIds.length === 0) throw httpError(400, "Your cart is empty");

    // FOR UPDATE — payment cholakalin onno keu ei gari kinte parbe na.
    const [cars] = await conn.query(
      "SELECT id, user_id, name, image, price, sold FROM cars WHERE id IN (?) FOR UPDATE",
      [carIds],
    );
    if (cars.length !== carIds.length) throw httpError(404, "Some cars no longer exist. Please review your cart.");
    const sold = cars.filter((c) => c.sold);
    if (sold.length) throw httpError(409, `Already sold: ${sold.map((c) => c.name).join(", ")}. Remove it from your cart.`);
    if (cars.some((c) => c.user_id === req.userId)) throw httpError(400, "You can't buy your own car");

    const total = cars.reduce((s, c) => s + Number(c.price), 0);
    const status = pay.ok ? "paid" : "failed";
    const [result] = await conn.query(
      `INSERT INTO orders (user_id, total, status, payment_method, payment_ref, transaction_id, failure_reason)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.userId, total, status, req.body.method, pay.ref, pay.ok ? newTransactionId() : null, pay.reason || null],
    );
    const orderId = result.insertId;
    await conn.query(
      "INSERT INTO order_items (order_id, car_id, car_name, car_image, seller_id, price) VALUES ?",
      [cars.map((c) => [orderId, c.id, c.name, c.image, c.user_id, c.price])],
    );

    if (pay.ok) {
      await conn.query("UPDATE cars SET sold = TRUE, featured = FALSE WHERE id IN (?)", [carIds]);
      await conn.query("INSERT INTO buys (user_id, car_id) VALUES ?", [
        carIds.map((id) => [req.userId, id]),
      ]);
      // Kena gari gula nijer cart theke shorai.
      await conn.query("DELETE FROM cart_items WHERE user_id = ? AND car_id IN (?)", [req.userId, carIds]);
    }
    await conn.commit();

    if (!pay.ok) {
      return res.status(402).json({ message: pay.reason, orderId, status });
    }
    res.status(201).json({ message: "Payment successful", orderId, status });
  } catch (err) {
    await conn.rollback().catch(() => {});
    next(err);
  } finally {
    conn.release();
  }
});

// ================= GET /orders — my orders =================
router.get("/", async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const [orders] = await db.query(
      `SELECT o.id, o.total, o.status, o.payment_method, o.payment_ref, o.transaction_id,
              o.failure_reason, o.created_at,
              COUNT(oi.id) AS item_count,
              SUBSTRING_INDEX(GROUP_CONCAT(oi.car_image ORDER BY oi.id), ',', 1) AS cover,
              SUBSTRING_INDEX(GROUP_CONCAT(oi.car_name ORDER BY oi.id SEPARATOR '||'), '||', 1) AS first_name
       FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = ?
       GROUP BY o.id ORDER BY o.id DESC`,
      [req.userId],
    );
    res.status(200).json(orders);
  } catch (err) {
    next(err);
  }
});

// ================= GET /orders/:id — receipt =================
router.get("/:id", async (req, res, next) => {
  const orderId = toId(req.params.id);
  if (!orderId) return res.status(400).json({ message: "Invalid order id" });
  try {
    const db = await connectTODatabase();
    const order = await getOrder(db, orderId);
    // Nijer order chara (admin bade) keu dekhte parbe na.
    if (!order || (order.user_id !== req.userId && req.userRole !== "admin"))
      return res.status(404).json({ message: "Order not found" });
    res.status(200).json(order);
  } catch (err) {
    next(err);
  }
});

export default router;
