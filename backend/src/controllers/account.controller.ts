import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { users, studentProfiles } from "../db/schemas/user_schema.js";
import { publicUser } from "./auth.controller.js";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  age: z.coerce.number().int().min(5).max(100),
  phone: z.string().trim().regex(/^\+?[0-9]{7,15}$/, "Invalid phone number"),
  section: z.string().trim().min(1).max(20).optional(),
  course: z.string().trim().min(1).max(120).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(100),
});

const loadAccount = async (id: string) => {
  const [user] = await db.select().from(users).where(eq(users.id, id));
  if (!user) return null;
  let profile = null;
  if (user.role === "student") {
    [profile] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, id));
  }
  return { user: publicUser(user), profile: profile ?? null };
};

const AVATAR_PREFIX = "/uploads/avatars/";
export const AVATAR_DIR = path.join(process.cwd(), "uploads", "avatars");

const deleteAvatarFile = async (url?: string | null) => {
  if (!url?.startsWith(AVATAR_PREFIX)) return;
  // basename() guards against path tricks
  await fs.unlink(path.join(AVATAR_DIR, path.basename(url))).catch(() => {});
};

export const getAccount = async (req: Request, res: Response) => {
  const data = await loadAccount(req.user!.id);
  if (!data) return res.status(404).json({ message: "User not found" });
  res.json(data);
};

export const updateProfile = async (req: Request, res: Response) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten().fieldErrors });
  }
  const { name, age, phone, section, course } = parsed.data;
  const { id, role } = req.user!;

  try {
    await db.transaction(async (tx) => {
      await tx.update(users).set({ name, age, phone }).where(eq(users.id, id));
      if (role === "student" && section && course) {
        await tx.update(studentProfiles).set({ section, course }).where(eq(studentProfiles.userId, id));
      }
    });
    res.json(await loadAccount(id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const changePassword = async (req: Request, res: Response) => {
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten().fieldErrors });
  }
  try {
    const [user] = await db.select().from(users).where(eq(users.id, req.user!.id));
    if (!user?.passwordHash) {
      return res.status(400).json({ message: "This account has no password (signed in with Google)" });
    }
    if (!(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }
    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
    res.json({ message: "Password updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const uploadAvatar = async (req: Request, res: Response) => {
  if (!req.file) return res.status(400).json({ message: "No image uploaded" });
  try {
    const [current] = await db.select({ avatarUrl: users.avatarUrl }).from(users).where(eq(users.id, req.user!.id));
    const avatarUrl = `${AVATAR_PREFIX}${req.file.filename}`;
    await db.update(users).set({ avatarUrl }).where(eq(users.id, req.user!.id));
    await deleteAvatarFile(current?.avatarUrl);
    res.json(await loadAccount(req.user!.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const removeAvatar = async (req: Request, res: Response) => {
  const [current] = await db.select({ avatarUrl: users.avatarUrl }).from(users).where(eq(users.id, req.user!.id));
  await db.update(users).set({ avatarUrl: null }).where(eq(users.id, req.user!.id));
  await deleteAvatarFile(current?.avatarUrl);
  res.json(await loadAccount(req.user!.id));
};