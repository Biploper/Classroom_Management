import { z } from 'zod'

// Change this list if your school uses different section names
export const SECTION_OPTIONS = ['A', 'B', 'C'] as const

export const assignmentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(120, 'Title must be 120 characters or fewer'),
  description: z.string().max(2000, 'Description must be 2000 characters or fewer'),
  due_date: z.string(),
  subject: z.string().trim().min(2, 'Subject is required').max(60, 'Subject is too long'),
  course: z.string().trim().min(1, 'Course is required').max(120, 'Course is too long'),
  sections: z.array(z.string()).min(1, 'Select at least one section'),
})

export type AssignmentFormValues = z.infer<typeof assignmentSchema>

// Form values -> what the API expects
export const toPayload = (values: AssignmentFormValues) => ({
  title: values.title.trim(),
  description: values.description.trim() || null,
  due_date: values.due_date ? new Date(values.due_date).toISOString() : null,
  subject: values.subject.trim(),
  course: values.course.trim(),
  sections: values.sections,
})