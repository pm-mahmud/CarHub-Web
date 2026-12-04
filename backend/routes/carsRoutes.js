import express from "express";
import { connectTODatabase } from "../lib/db.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { carImages, uploadedFiles, removeImages } from "../middleware/upload.js";
import { OPTIONS, toId, validateCar } from "../lib/validate.js";
import {
  CAR_FIELDS,
  searchCars,
  getCar,
  createCar,
  updateCar,
  deleteCar,
  parseIds,
} from "../lib/carService.js";

const router = express.Router();

// ================= GET /cars — search, filter, sort, pagination =================
router.get("/", async (req, res, next) => {
  try {
    res.status(200).json(await searchCars(req.query));
  } catch (err) {
    next(err);
  }
});

// ================= GET /cars/meta — filter er option + brand/body type count =================
router.get("/meta", async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const [brands] = await db.query(
      `SELECT brand AS name, COUNT(*) AS count FROM cars
       WHERE sold = FALSE AND brand IS NOT NULL GROUP BY brand ORDER BY count DESC, brand`,
    );
    const [bodyTypes] = await db.query(
      `SELECT body_type AS name, COUNT(*) AS count FROM cars
       WHERE sold = FALSE AND body_type IS NOT NULL GROUP BY body_type`,
    );
    const [locations] = await db.query(
      `SELECT DISTINCT location AS name FROM cars
       WHERE sold = FALSE AND location IS NOT NULL ORDER BY location`,
    );
    const [[stats]] = await db.query(
      `SELECT COUNT(*) AS available, MIN(price) AS minPrice, MAX(price) AS maxPrice,
              MIN(year) AS minYear, MAX(year) AS maxYear
       FROM cars WHERE sold = FALSE`,
    );
    const [[{ sold }]] = await db.query("SELECT COUNT(*) AS sold FROM cars WHERE sold = TRUE");
    const [[{ users }]] = await db.query("SELECT COUNT(*) AS users FROM users");

    res.status(200).json({
      options: OPTIONS,
      brands,
      bodyTypes,
      locations: locations.map((l) => l.name),
      stats: { ...stats, sold, users },
    });
  } catch (err) {
    next(err);
  }
});

// ================= POST /cars/add — 1 to 8 images =================
router.post("/add", verifyToken, carImages, async (req, res, next) => {
  const filenames = uploadedFiles(req).map((f) => f.filename);
  const { value, error } = validateCar(req.body);
  if (error) {
    await removeImages(filenames);
    return res.status(400).json({ message: error });
  }
  try {
    const id = await createCar(req.userId, value, filenames);
    res.status(201).json({ message: "Car posted successfully!", id });
  } catch (err) {
    await removeImages(filenames);
    next(err);
  }
});

// ================= GET /cars/user/:userId — a seller's cars =================
router.get("/user/:userId", async (req, res, next) => {
  const userId = toId(req.params.userId);
  if (!userId) return res.status(400).json({ message: "Invalid user id" });
  try {
    const db = await connectTODatabase();
    const [rows] = await db.query(
      `SELECT ${CAR_FIELDS} FROM cars JOIN users ON cars.user_id = users.id
       WHERE cars.user_id = ? ORDER BY cars.created_at DESC`,
      [userId],
    );
    res.status(200).json(rows);
  } catch (err) {
    next(err);
  }
});

// ================= GET /cars/buys/me — cars I bought =================
const getBoughtCars = async (userId) => {
  const db = await connectTODatabase();
  const [rows] = await db.query(
    `SELECT ${CAR_FIELDS}, buys.purchased_at
     FROM buys
     JOIN cars ON buys.car_id = cars.id
     JOIN users ON cars.user_id = users.id
     WHERE buys.user_id = ?
     ORDER BY buys.id DESC`,
    [userId],
  );
  return rows;
};

router.get("/buys/me", verifyToken, async (req, res, next) => {
  try {
    res.status(200).json(await getBoughtCars(req.userId));
  } catch (err) {
    next(err);
  }
});

router.get("/buys/user/:userId", verifyToken, async (req, res, next) => {
  const userId = toId(req.params.userId);
  if (!userId) return res.status(400).json({ message: "Invalid user id" });
  if (userId !== req.userId && req.userRole !== "admin")
    return res.status(403).json({ message: "You can only view your own purchases" });
  try {
    res.status(200).json(await getBoughtCars(userId));
  } catch (err) {
    next(err);
  }
});

// ================= POST /cars/buy/:id — bondho =================
// Ekhon kena hoy shudhu checkout (POST /orders/checkout) diye, payment shoho.
router.post("/buy/:id", (req, res) =>
  res.status(410).json({ message: "Please buy through checkout (POST /orders/checkout)" }),
);

// ================= GET /cars/:id — details + images =================
router.get("/:id", async (req, res, next) => {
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

// ================= PUT /cars/:id — owner edits =================
router.put("/:id", verifyToken, carImages, async (req, res, next) => {
  const carId = toId(req.params.id);
  const newFiles = uploadedFiles(req).map((f) => f.filename);
  const { value, error } = validateCar(req.body, { partial: true });
  if (!carId || error) {
    await removeImages(newFiles);
    return res.status(400).json({ message: error || "Invalid car id" });
  }
  try {
    await updateCar(carId, req.userId, {
      value,
      newFiles,
      removeIds: parseIds(req.body.removeImageIds),
    });
    res.status(200).json({ message: "Car updated successfully" });
  } catch (err) {
    await removeImages(newFiles);
    next(err);
  }
});

// ================= DELETE /cars/:id — owner deletes =================
router.delete("/:id", verifyToken, async (req, res, next) => {
  const carId = toId(req.params.id);
  if (!carId) return res.status(400).json({ message: "Invalid car id" });
  try {
    await deleteCar(carId, req.userId);
    res.status(200).json({ message: "Car deleted successfully" });
  } catch (err) {
    next(err);
  }
});

export default router;
