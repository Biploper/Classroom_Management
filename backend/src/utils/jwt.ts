import jwt from "jsonwebtoken";

export type JwtPayload = { id: string; role: "student" | "teacher" };

const secret = process.env.JWT_SECRET!;

export const signToken = (payload: JwtPayload) =>
  jwt.sign(payload, secret, { expiresIn: "7d" });

export const verifyToken = (token: string) =>
  jwt.verify(token, secret) as JwtPayload;

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};