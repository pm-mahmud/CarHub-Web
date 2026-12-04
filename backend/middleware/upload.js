import multer from "multer";
import path from "path";
import fs from "fs/promises";

export const UPLOAD_DIR = "uploads";

const ALLOWED_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, `${UPLOAD_DIR}/`),
  // User er dewa filename use kori na — shudhu random nam + mimetype theke extension.
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, unique + ALLOWED_TYPES[file.mimetype]);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    const err = new Error("Only JPG, PNG, WEBP or GIF images are allowed");
    err.status = 400;
    cb(err);
  },
});

export const MAX_IMAGES = 8;

// Form field "images" (multiple) ar purono "image" (single) — duitai accept kori.
export const carImages = upload.fields([
  { name: "images", maxCount: MAX_IMAGES },
  { name: "image", maxCount: 1 },
]);

export const uploadedFiles = (req) => [
  ...(req.files?.images || []),
  ...(req.files?.image || []),
];

export const removeImages = (filenames) =>
  Promise.all([...new Set(filenames.filter(Boolean))].map(removeImage));

// Gari delete/update hole purono image file muche fela.
export const removeImage = async (filename) => {
  if (!filename) return;
  try {
    await fs.unlink(path.join(UPLOAD_DIR, path.basename(filename)));
  } catch (err) {
    if (err.code !== "ENOENT") console.error("Failed to remove image:", err.message);
  }
};
