import { z } from "zod";

const base = {
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  age: z.coerce.number().int().min(5).max(100),
  phone: z.string().trim().regex(/^\+?[0-9]{7,15}$/, "Invalid phone number"),
};

const studentSignup = z.object({
  ...base,
  role: z.literal("student"),
  section: z.string().trim().min(1).max(20),
  course: z.string().trim().min(1).max(120),
});

const teacherSignup = z.object({
  ...base,
  role: z.literal("teacher"),
  inviteCode: z.string().min(1, "Invite code is required"),
});

export const signupSchema = z.discriminatedUnion("role", [
  studentSignup,
  teacherSignup,
]);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export type SignupInput = z.infer<typeof signupSchema>;