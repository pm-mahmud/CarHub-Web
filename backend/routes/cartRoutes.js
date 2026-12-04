import express from "express";
import { connectTODatabase } from "../lib/db.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { toId } from "../lib/validate.js";

const router = express.Router();
router.use(verifyToken);

// Cart er gari gula — bikri hoye gele ba nijer gari hole "available: false".
export const getCart = async (userId) => {
  const db = await connectTODatabase();
  const [rows] = await db.query(
    `SELECT ci.id AS cart_id, ci.created_at AS added_at,
            c.id, c.user_id, c.name, c.brand, c.model, c.year, c.mileage, c.fuel_type,
            c.transmission, c.body_type, c.car_condition, c.location, c.price, c.image, c.sold,
            u.username
     FROM cart_items ci
     JOIN cars c ON c.id = ci.car_id
     JOIN users u ON u.id = c.user_id
     WHERE ci.user_id = ?
     ORDER BY ci.id DESC`,
    [userId],
  );
  const items = rows.map((r) => ({ ...r, available: !r.sold && r.user_id !== userId }));
  const total = items.filter((i) => i.available).reduce((s, i) => s + Number(i.price), 0);
  return { items, count: items.length, total };
};

// GET /cart
router.get("/", async (req, res, next) => {
  try {
    res.status(200).json(await getCart(req.userId));
  } catch (err) {
    next(err);
  }
});

// POST /cart { carId }
router.post("/", async (req, res, next) => {
  const carId = toId(req.body.carId);
  if (!carId) return res.status(400).json({ message: "Invalid car id" });
  try {
    const db = await connectTODatabase();
    const [[car]] = await db.query("SELECT user_id, sold FROM cars WHERE id = ?", [carId]);
    if (!car) return res.status(404).json({ message: "Car not found" });
    if (car.sold) return res.status(400).json({ message: "This car is already sold" });
    if (car.user_id === req.userId)
      return res.status(400).json({ message: "You can't add your own car to the cart" });

    await db.query("INSERT IGNORE INTO cart_items (user_id, car_id) VALUES (?, ?)", [
      req.userId,
      carId,
    ]);
    res.status(201).json({ message: "Added to cart", ...(await getCart(req.userId)) });
  } catch (err) {
    next(err);
  }
});

// DELETE /cart/:carId
router.delete("/:carId", async (req, res, next) => {
  const carId = toId(req.params.carId);
  if (!carId) return res.status(400).json({ message: "Invalid car id" });
  try {
    const db = await connectTODatabase();
    await db.query("DELETE FROM cart_items WHERE user_id = ? AND car_id = ?", [req.userId, carId]);
    res.status(200).json({ message: "Removed from cart", ...(await getCart(req.userId)) });
  } catch (err) {
    next(err);
  }
});

// DELETE /cart — shob khali
router.delete("/", async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    await db.query("DELETE FROM cart_items WHERE user_id = ?", [req.userId]);
    res.status(200).json({ message: "Cart cleared", items: [], count: 0, total: 0 });
  } catch (err) {
    next(err);
  }
});

export default router;
