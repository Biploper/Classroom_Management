import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { users, studentProfiles } from "../db/schemas/user_schema.js";
import { signupSchema, loginSchema } from "../validations/auth.schema.js";
import { signToken, cookieOptions } from "../utils/jwt.js";

export const publicUser = (u: typeof users.$inferSelect) => ({
  id: u.id, email: u.email, name: u.name, role: u.role,
  age: u.age, phone: u.phone, avatarUrl: u.avatarUrl,
});

export const signup = async (req: Request, res: Response) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Validation failed", errors: parsed.error.flatten().fieldErrors });
  }
  const data = parsed.data;

  if (data.role === "teacher" && data.inviteCode !== process.env.TEACHER_INVITE_CODE) {
    return res.status(403).json({ message: "Invalid teacher invite code" });
  }

  try {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, data.email));
    if (existing) return res.status(409).json({ message: "Email already registered" });

    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = await db.transaction(async (tx) => {
      const [created] = await tx.insert(users).values({
        email: data.email,
        passwordHash,
        name: data.name,
        role: data.role,
        age: data.age,
        phone: data.phone,
      }).returning();

      if (data.role === "student") {
        await tx.insert(studentProfiles).values({
          userId: created.id,
          section: data.section,
          course: data.course,
        });
      }
      return created;
    });

    res.cookie("token", signToken({ id: user.id, role: user.role }), cookieOptions);
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const login = async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid email or password" });

  try {
    const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email));
    // Same message for both cases so we don't leak which emails exist
    if (!user || !user.passwordHash || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.cookie("token", signToken({ id: user.id, role: user.role }), cookieOptions);
    res.json({ user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const logout = (_req: Request, res: Response) => {
  res.clearCookie("token", { ...cookieOptions, maxAge: undefined });
  res.json({ message: "Logged out" });
};

export const me = async (req: Request, res: Response) => {
  const [user] = await db.select().from(users).where(eq(users.id, req.user!.id));
  if (!user) return res.status(404).json({ message: "User not found" });

  let profile = null;
  if (user.role === "student") {
    [profile] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, user.id));
  }
  res.json({ user: publicUser(user), profile });
};

