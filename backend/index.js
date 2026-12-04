import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "fs";
import multer from "multer";
import authRouter from "./routes/authRoutes.js";
import carsRouter from "./routes/carsRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import { checkDatabase } from "./lib/db.js";
import { migrate } from "./lib/migrate.js";
import { UPLOAD_DIR } from "./middleware/upload.js";

if (!process.env.JWT_KEY || process.env.JWT_KEY.length < 32) {
  console.error("❌ JWT_KEY missing or too short (min 32 chars). Check backend/.env");
  process.exit(1);
}

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();

// CORS_ORIGIN=https://site1.com,https://site2.com — na dile shob origin allow.
const origins = process.env.CORS_ORIGIN?.split(",").map((s) => s.trim()).filter(Boolean);
app.use(cors(origins?.length ? { origin: origins } : undefined));
app.set("trust proxy", 1); // Railway er proxy er pichhe asol IP pawar jonno
app.use(express.json({ limit: "100kb" }));

app.use("/auth", authRouter);
app.use("/cars", carsRouter);
app.use(
  "/uploads",
  express.static(UPLOAD_DIR, { dotfiles: "deny", index: false, maxAge: "7d" }),
);
app.use("/admin", adminRoutes);
app.use("/messages", messageRoutes);
app.use("/cart", cartRoutes);
app.use("/orders", orderRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// Central error handler — internal error details client e jay na, shudhu server log e.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: "Image must be 5 MB or smaller",
      LIMIT_UNEXPECTED_FILE: "Too many images (max 8) or wrong field name",
    };
    const message = messages[err.code] || err.message;
    return res.status(400).json({ message });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

checkDatabase()
  .then(migrate)
  .then(() => {
    console.log("✅ Database connected");
    const PORT = process.env.PORT || 3006;
    app.listen(PORT, () => console.log(`🚀 Server is running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("❌ Database connection failed:", err.message);
    process.exit(1);
  });
