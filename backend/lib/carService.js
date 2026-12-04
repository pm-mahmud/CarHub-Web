import { connectTODatabase } from "./db.js";
import { removeImages, MAX_IMAGES } from "../middleware/upload.js";
import { OPTIONS, toId } from "./validate.js";

export const CAR_FIELDS = `cars.id, cars.user_id, cars.name, cars.brand, cars.model, cars.year,
  cars.mileage, cars.fuel_type, cars.transmission, cars.body_type, cars.car_condition,
  cars.color, cars.location, cars.price, cars.description, cars.image, cars.sold,
  cars.featured, cars.created_at, users.username`;

export const httpError = (status, message) => {
  const e = new Error(message);
  e.status = status;
  return e;
};

// ---------- Search / filter ----------
// Query: q, brand, body_type, fuel_type, transmission, car_condition, location,
//        minPrice, maxPrice, minYear, maxYear, featured, exclude, sort, page, limit, status
const SORTS = {
  newest: "cars.created_at DESC, cars.id DESC",
  oldest: "cars.created_at ASC, cars.id ASC",
  price_asc: "cars.price ASC",
  price_desc: "cars.price DESC",
  year_desc: "cars.year DESC",
  mileage_asc: "cars.mileage IS NULL, cars.mileage ASC",
};

export const searchCars = async (query, { includeSold = false } = {}) => {
  const db = await connectTODatabase();
  const where = [];
  const params = [];
  const text = (k) => (typeof query[k] === "string" ? query[k].trim() : "");
  const num = (k) => {
    const v = Number(query[k]);
    return query[k] !== undefined && query[k] !== "" && Number.isFinite(v) ? v : null;
  };

  const status = text("status");
  if (!includeSold || status === "available") where.push("cars.sold = FALSE");
  else if (status === "sold") where.push("cars.sold = TRUE");

  const q = text("q");
  if (q) {
    where.push(
      "(cars.name LIKE ? OR cars.model LIKE ? OR cars.brand LIKE ? OR cars.location LIKE ?)",
    );
    params.push(...Array(4).fill(`%${q}%`));
  }
  for (const key of ["brand", "location"]) {
    const v = text(key);
    if (v) {
      where.push(`cars.${key} = ?`);
      params.push(v);
    }
  }
  for (const key of Object.keys(OPTIONS)) {
    const v = text(key);
    if (v && OPTIONS[key].includes(v)) {
      where.push(`cars.${key} = ?`);
      params.push(v);
    }
  }
  const ranges = [
    ["minPrice", "cars.price >= ?"],
    ["maxPrice", "cars.price <= ?"],
    ["minYear", "cars.year >= ?"],
    ["maxYear", "cars.year <= ?"],
  ];
  for (const [key, sql] of ranges) {
    const v = num(key);
    if (v !== null) {
      where.push(sql);
      params.push(v);
    }
  }
  if (query.featured === "1" || query.featured === "true") where.push("cars.featured = TRUE");
  const exclude = toId(query.exclude);
  if (exclude) {
    where.push("cars.id <> ?");
    params.push(exclude);
  }

  const orderBy = SORTS[query.sort] || SORTS.newest;
  const limit = Math.min(Math.max(toId(query.limit) || 12, 1), 100);
  const page = toId(query.page) || 1;
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [[{ total }]] = await db.query(
    `SELECT COUNT(*) AS total FROM cars ${whereSql}`,
    params,
  );
  const [cars] = await db.query(
    `SELECT ${CAR_FIELDS},
       (SELECT COUNT(*) FROM car_images ci WHERE ci.car_id = cars.id) AS image_count
     FROM cars JOIN users ON cars.user_id = users.id
     ${whereSql}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );

  return { cars, page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) };
};

// ---------- Single car ----------
export const getCar = async (carId) => {
  const db = await connectTODatabase();
  const [rows] = await db.query(
    `SELECT ${CAR_FIELDS}, users.created_at AS seller_since
     FROM cars JOIN users ON cars.user_id = users.id WHERE cars.id = ?`,
    [carId],
  );
  if (rows.length === 0) return null;
  const [images] = await db.query(
    "SELECT id, filename FROM car_images WHERE car_id = ? ORDER BY position, id",
    [carId],
  );
  const car = rows[0];
  car.images = images.length ? images : [{ id: null, filename: car.image }];
  return car;
};

// Ekta (ba onek) gari er shob image filename — file muche felar jonno.
export const carImageFiles = async (db, carIds) => {
  if (carIds.length === 0) return [];
  const [rows] = await db.query(
    `SELECT filename FROM car_images WHERE car_id IN (?)
     UNION SELECT image FROM cars WHERE id IN (?)`,
    [carIds, carIds],
  );
  return rows.map((r) => r.filename);
};

const COLUMNS = [
  "name", "brand", "model", "year", "mileage", "fuel_type", "transmission",
  "body_type", "car_condition", "color", "location", "price", "description",
];

// ---------- Create ----------
export const createCar = async (ownerId, value, filenames, { featured = false } = {}) => {
  if (filenames.length === 0 || filenames.length > MAX_IMAGES)
    throw httpError(400, `Add between 1 and ${MAX_IMAGES} images`);

  const db = await connectTODatabase();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const cols = COLUMNS.filter((c) => value[c] !== undefined);
    const [result] = await conn.query(
      `INSERT INTO cars (user_id, ${cols.join(", ")}, image, featured)
       VALUES (?, ${cols.map(() => "?").join(", ")}, ?, ?)`,
      [ownerId, ...cols.map((c) => value[c]), filenames[0], featured],
    );
    await conn.query("INSERT INTO car_images (car_id, filename, position) VALUES ?", [
      filenames.map((f, i) => [result.insertId, f, i]),
    ]);
    await conn.commit();
    return result.insertId;
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
};

// ---------- Update ----------
// asAdmin = true hole owner check ar "sold" check hoy na, featured/sold o bodlano jay.
export const updateCar = async (
  carId,
  userId,
  { value, newFiles = [], removeIds = [], extra = {} },
  { asAdmin = false } = {},
) => {
  const db = await connectTODatabase();
  const conn = await db.getConnection();
  let removedFiles = [];
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      "SELECT user_id, sold FROM cars WHERE id = ? FOR UPDATE",
      [carId],
    );
    if (rows.length === 0) throw httpError(404, "Car not found");
    if (!asAdmin && rows[0].user_id !== userId)
      throw httpError(403, "You are not allowed to edit this car");
    if (!asAdmin && rows[0].sold) throw httpError(400, "A sold car cannot be edited");

    if (removeIds.length) {
      const [toRemove] = await conn.query(
        "SELECT filename FROM car_images WHERE car_id = ? AND id IN (?)",
        [carId, removeIds],
      );
      removedFiles = toRemove.map((r) => r.filename);
      await conn.query("DELETE FROM car_images WHERE car_id = ? AND id IN (?)", [
        carId,
        removeIds,
      ]);
    }
    if (newFiles.length) {
      const [[{ maxPos }]] = await conn.query(
        "SELECT COALESCE(MAX(position), -1) AS maxPos FROM car_images WHERE car_id = ?",
        [carId],
      );
      await conn.query("INSERT INTO car_images (car_id, filename, position) VALUES ?", [
        newFiles.map((f, i) => [carId, f, maxPos + 1 + i]),
      ]);
    }

    const [[{ count }]] = await conn.query(
      "SELECT COUNT(*) AS count FROM car_images WHERE car_id = ?",
      [carId],
    );
    if (count === 0) throw httpError(400, "A car must have at least one image");
    if (count > MAX_IMAGES)
      throw httpError(400, `A car can have at most ${MAX_IMAGES} images`);

    const fields = { ...value };
    if (asAdmin) {
      if (extra.featured !== undefined) fields.featured = extra.featured;
      if (extra.sold !== undefined) fields.sold = extra.sold;
    }
    const keys = Object.keys(fields).filter((k) => COLUMNS.includes(k) || k === "featured" || k === "sold");
    if (keys.length === 0 && !newFiles.length && !removeIds.length)
      throw httpError(400, "Nothing to update");
    if (keys.length) {
      await conn.query(
        `UPDATE cars SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`,
        [...keys.map((k) => fields[k]), carId],
      );
    }

    // Prothom image ke cover banai.
    const [[first]] = await conn.query(
      "SELECT filename FROM car_images WHERE car_id = ? ORDER BY position, id LIMIT 1",
      [carId],
    );
    await conn.query("UPDATE cars SET image = ? WHERE id = ?", [first.filename, carId]);

    await conn.commit();
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
  await removeImages(removedFiles);
};

// ---------- Delete ----------
// force = true (admin) hole bikri howa garir purchase record o muche fele.
export const deleteCar = async (carId, userId, { asAdmin = false } = {}) => {
  const db = await connectTODatabase();
  const [rows] = await db.query("SELECT user_id, sold FROM cars WHERE id = ?", [carId]);
  if (rows.length === 0) throw httpError(404, "Car not found");
  if (!asAdmin && rows[0].user_id !== userId)
    throw httpError(403, "You are not allowed to delete this car");
  if (!asAdmin && rows[0].sold) throw httpError(400, "A sold car cannot be deleted");

  const files = await carImageFiles(db, [carId]);
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM buys WHERE car_id = ?", [carId]);
    await conn.query("DELETE FROM cars WHERE id = ?", [carId]);
    await conn.commit();
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
  await removeImages(files);
};

// Form theke "removeImageIds=3,7" parse kora.
export const parseIds = (v) => String(v || "").split(",").map(toId).filter(Boolean);
