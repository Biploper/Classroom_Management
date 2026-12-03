import { Router } from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import {
  getAccount, updateProfile, changePassword, uploadAvatar, removeAvatar, AVATAR_DIR,
} from "../controllers/account.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

fs.mkdirSync(AVATAR_DIR, { recursive: true });

const EXT: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const upload = multer({
  storage: multer.diskStorage({
    destination: AVATAR_DIR,
    // never trust the client's filename; derive the extension from the mimetype
    filename: (req, file, cb) => cb(null, `${req.user!.id}-${Date.now()}${EXT[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(new Error("Only JPG, PNG or WebP images are allowed")),
});

const router = Router();
router.use(requireAuth);

router.get("/", getAccount);
router.patch("/profile", updateProfile);
router.post("/password", changePassword);
router.post(
  "/avatar",
  (req, res, next) =>
    upload.single("avatar")(req, res, (err) => {
      if (!err) return next();
      const message = (err as any).code === "LIMIT_FILE_SIZE" ? "Image must be under 2 MB" : err.message;
      res.status(400).json({ message });
    }),
  uploadAvatar
);
router.delete("/avatar", removeAvatar);

export default router;