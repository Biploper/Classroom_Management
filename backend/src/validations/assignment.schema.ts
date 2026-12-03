import { z } from "zod";

const sections = z
  .array(z.string().trim().toUpperCase().min(1).max(20))
  .min(1, "Select at least one section")
  .max(20)
  .transform((list) => [...new Set(list)]); // drop duplicates

export const createAssignmentSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().max(2000).nullable().optional(),
  due_date: z.coerce.date().nullable().optional(),
  subject: z.string().trim().min(2, "Subject is required").max(60),
  course: z.string().trim().min(1, "Course is required").max(120),
  sections,
});

export const updateAssignmentSchema = createAssignmentSchema.partial();