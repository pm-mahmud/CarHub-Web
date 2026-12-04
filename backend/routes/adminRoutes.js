import express from "express";
import { verifyToken, verifyAdmin } from "../middleware/verifyToken.js";
import { connectTODatabase } from "../lib/db.js";
import { carImages, uploadedFiles, removeImages } from "../middleware/upload.js";
import { toId, validateCar } from "../lib/validate.js";
import {
  searchCars,
  getCar,
  createCar,
  updateCar,
  deleteCar,
  carImageFiles,
  parseIds,
  httpError,
} from "../lib/carService.js";

const router = express.Router();

// Ei file er shob route e login + admin (database theke fresh check) lagbe.
router.use(verifyToken, verifyAdmin);

const bool = (v) =>
  v === undefined || v === "" ? undefined : v === true || v === "true" || v === "1" || v === 1;

// ===================== Dashboard stats =====================
router.get("/stats", async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const [[counts]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE role = 'admin') AS admins,
        (SELECT COUNT(*) FROM cars) AS cars,
        (SELECT COUNT(*) FROM cars WHERE sold = FALSE) AS available,
        (SELECT COUNT(*) FROM cars WHERE sold = TRUE) AS sold,
        (SELECT COUNT(*) FROM cars WHERE featured = TRUE) AS featured,
        (SELECT COALESCE(SUM(c.price), 0) FROM buys b JOIN cars c ON c.id = b.car_id) AS salesValue,
        (SELECT COALESCE(SUM(price), 0) FROM cars WHERE sold = FALSE) AS inventoryValue,
        (SELECT COUNT(*) FROM messages) AS messages,
        (SELECT COUNT(*) FROM orders WHERE status = 'paid') AS paidOrders,
        (SELECT COUNT(*) FROM orders WHERE status = 'failed') AS failedPayments,
        (SELECT COUNT(*) FROM users WHERE created_at >= NOW() - INTERVAL 7 DAY) AS newUsers
    `);
    const [byBrand] = await db.query(`
      SELECT COALESCE(brand, 'Other') AS name, COUNT(*) AS count
      FROM cars GROUP BY COALESCE(brand, 'Other') ORDER BY count DESC LIMIT 8`);
    const [recentCars] = await db.query(`
      SELECT cars.id, cars.name, cars.price, cars.image, cars.sold, cars.created_at, users.username
      FROM cars JOIN users ON users.id = cars.user_id
      ORDER BY cars.created_at DESC, cars.id DESC LIMIT 5`);
    const [recentSales] = await db.query(`
      SELECT b.id, b.purchased_at, c.id AS car_id, c.name AS car_name, c.price, c.image,
             buyer.username AS buyer, seller.username AS seller
      FROM buys b
      JOIN cars c ON c.id = b.car_id
      JOIN users buyer ON buyer.id = b.user_id
      JOIN users seller ON seller.id = c.user_id
      ORDER BY b.id DESC LIMIT 5`);
    res.status(200).json({ counts, byBrand, recentCars, recentSales });
  } catch (err) {
    next(err);
  }
});

// ===================== Users =====================
router.get("/all-users", async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const [rows] = await db.query(
      `SELECT u.id, u.username, u.email, u.role, u.created_at,
              (SELECT COUNT(*) FROM cars c WHERE c.user_id = u.id) AS listings,
              (SELECT COUNT(*) FROM buys b WHERE b.user_id = u.id) AS purchases, u.email_verified
       FROM users u
       ${q ? "WHERE u.username LIKE ? OR u.email LIKE ?" : ""}
       ORDER BY u.id DESC`,
      q ? [`%${q}%`, `%${q}%`] : [],
    );
    res.status(200).json({ users: rows });
  } catch (err) {
    next(err);
  }
});

router.patch("/users/:id/role", async (req, res, next) => {
  const userId = toId(req.params.id);
  const role = req.body.role;
  if (!userId || !["user", "admin"].includes(role))
    return res.status(400).json({ message: "Invalid user or role" });
  if (userId === req.userId)
    return res.status(400).json({ message: "You cannot change your own role" });
  try {
    const db = await connectTODatabase();
    const [result] = await db.query("UPDATE users SET role = ? WHERE id = ?", [role, userId]);
    if (!result.affectedRows) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ message: `Role changed to ${role}` });
  } catch (err) {
    next(err);
  }
});

router.delete("/delete-user/:id", async (req, res, next) => {
  const userId = toId(req.params.id);
  if (!userId) return res.status(400).json({ message: "Invalid user id" });
  if (userId === req.userId)
    return res.status(400).json({ message: "You cannot delete your own account" });

  const db = await connectTODatabase();
  const conn = await db.getConnection();
  try {
    const [rows] = await conn.query("SELECT role FROM users WHERE id = ?", [userId]);
    if (rows.length === 0) throw httpError(404, "User not found");
    if (rows[0].role === "admin")
      throw httpError(403, "Remove admin role first, then delete the user");

    const [cars] = await conn.query("SELECT id FROM cars WHERE user_id = ?", [userId]);
    const carIds = cars.map((c) => c.id);
    const files = await carImageFiles(conn, carIds);

    // Shob delete ekshathe — majhe fail hole kichui delete hobe na.
    await conn.beginTransaction();
    await conn.query("DELETE FROM buys WHERE user_id = ?", [userId]);
    if (carIds.length) await conn.query("DELETE FROM buys WHERE car_id IN (?)", [carIds]);
    await conn.query("DELETE FROM cars WHERE user_id = ?", [userId]);
    await conn.query("DELETE FROM users WHERE id = ?", [userId]);
    await conn.commit();

    await removeImages(files);
    res.status(200).json({ message: "User and all related data deleted" });
  } catch (err) {
    await conn.rollback().catch(() => {});
    next(err);
  } finally {
    conn.release();
  }
});

// ===================== Cars =====================
// GET /admin/all-cars?q=&status=available|sold&brand=&page=&limit=
router.get("/all-cars", async (req, res, next) => {
  try {
    res.status(200).json(await searchCars({ limit: 20, ...req.query }, { includeSold: true }));
  } catch (err) {
    next(err);
  }
});

router.get("/cars/:id", async (req, res, next) => {
  const carId = toId(req.params.id);
  if (!carId) return res.status(400).json({ message: "Invalid car id" });
  try {
    const car = await getCar(carId);
    if (!car) return res.status(404).json({ message: "Car not found" });
    res.status(200).json(car);
  } catch (err) {
    next(err);
  }
});

// Admin nijer nam e (CarHub official) gari add kore.
router.post("/cars", carImages, async (req, res, next) => {
  const filenames = uploadedFiles(req).map((f) => f.filename);
  const { value, error } = validateCar(req.body);
  if (error) {
    await removeImages(filenames);
    return res.status(400).json({ message: error });
  }
  try {
    const id = await createCar(req.userId, value, filenames, {
      featured: bool(req.body.featured) ?? false,
    });
    res.status(201).json({ message: "Car added", id });
  } catch (err) {
    await removeImages(filenames);
    next(err);
  }
});

router.put("/cars/:id", carImages, async (req, res, next) => {
  const carId = toId(req.params.id);
  const newFiles = uploadedFiles(req).map((f) => f.filename);
  const { value, error } = validateCar(req.body, { partial: true });
  if (!carId || error) {
    await removeImages(newFiles);
    return res.status(400).json({ message: error || "Invalid car id" });
  }
  try {
    await updateCar(
      carId,
      req.userId,
      {
        value,
        newFiles,
        removeIds: parseIds(req.body.removeImageIds),
        extra: { featured: bool(req.body.featured), sold: bool(req.body.sold) },
      },
      { asAdmin: true },
    );
    res.status(200).json({ message: "Car updated" });
  } catch (err) {
    await removeImages(newFiles);
    next(err);
  }
});

// Featured on/off — table theke ek click e.
router.patch("/cars/:id/featured", async (req, res, next) => {
  const carId = toId(req.params.id);
  const featured = bool(req.body.featured);
  if (!carId || featured === undefined)
    return res.status(400).json({ message: "Invalid request" });
  try {
    const db = await connectTODatabase();
    const [result] = await db.query("UPDATE cars SET featured = ? WHERE id = ?", [
      featured,
      carId,
    ]);
    if (!result.affectedRows) return res.status(404).json({ message: "Car not found" });
    res.status(200).json({ message: featured ? "Marked as featured" : "Removed from featured" });
  } catch (err) {
    next(err);
  }
});

const removeCar = async (req, res, next) => {
  const carId = toId(req.params.id);
  if (!carId) return res.status(400).json({ message: "Invalid car id" });
  try {
    await deleteCar(carId, req.userId, { asAdmin: true });
    res.status(200).json({ message: "Car deleted" });
  } catch (err) {
    next(err);
  }
};
router.delete("/cars/:id", removeCar);
router.delete("/delete-car/:id", removeCar); // purono path

// ===================== Purchases =====================
router.get("/purchases", async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const [rows] = await db.query(`
      SELECT b.id, b.purchased_at, c.id AS car_id, c.name AS car_name, c.brand, c.price, c.image,
             buyer.id AS buyer_id, buyer.username AS buyer, buyer.email AS buyer_email,
             seller.id AS seller_id, seller.username AS seller,
             o.id AS order_id, o.payment_method, o.payment_ref, o.transaction_id
      FROM buys b
      JOIN cars c ON c.id = b.car_id
      JOIN users buyer ON buyer.id = b.user_id
      JOIN users seller ON seller.id = c.user_id
      LEFT JOIN orders o ON o.id = (
        SELECT MAX(oi.order_id) FROM order_items oi JOIN orders o2 ON o2.id = oi.order_id
        WHERE oi.car_id = b.car_id AND o2.user_id = b.user_id AND o2.status = 'paid')
      ORDER BY b.id DESC`);
    res.status(200).json(rows);
  } catch (err) {
    next(err);
  }
});

export default router;
