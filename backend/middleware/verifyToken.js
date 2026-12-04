import jwt from "jsonwebtoken";
import { connectTODatabase } from "../lib/db.js";

export const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Please log in first" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_KEY);
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  } catch {
    res.status(401).json({ message: "Session expired, please log in again" });
  }
};

// Token er role e bharsha na kore database theke check kori —
// kauke admin theke shoriye dile shathe shathe access bondho hoye jay.
export const verifyAdmin = async (req, res, next) => {
  try {
    const db = await connectTODatabase();
    const [[user]] = await db.query("SELECT role FROM users WHERE id = ?", [req.userId]);
    if (!user) return res.status(401).json({ message: "Account no longer exists" });
    if (user.role !== "admin")
      return res.status(403).json({ message: "Access denied. Admins only." });
    req.userRole = "admin";
    next();
  } catch (err) {
    next(err);
  }
};
