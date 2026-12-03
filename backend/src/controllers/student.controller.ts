import type { Request, Response } from "express";
import { and, arrayContains, asc, desc, eq, gte, ilike, isNotNull, isNull, lt, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { assignments, assignmentSubmissions } from "../db/schemas/assignment_schema.js";
import { studentProfiles } from "../db/schemas/user_schema.js";

type Scope = { section: string; course: string };
const completedAt = assignmentSubmissions.completedAt;

const loadScope = async (req: Request, res: Response): Promise<Scope | null> => {
  const [scope] = await db
    .select({ section: studentProfiles.section, course: studentProfiles.course })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, req.user!.id));
  if (!scope) res.status(403).json({ message: "Student profile not found" });
  return scope ?? null;
};

/** Only assignments for the student's course AND section */
const visibleTo = (s: Scope) =>
  and(
    sql`lower(${assignments.course}) = ${s.course.toLowerCase()}`,
    arrayContains(assignments.sections, [s.section.toUpperCase()])
  )!;

/** Join condition: this student's submission for each assignment */
const mine = (userId: string) =>
  and(eq(assignmentSubmissions.assignmentId, assignments.id), eq(assignmentSubmissions.userId, userId))!;

const rowShape = {
  id: assignments.id,
  title: assignments.title,
  description: assignments.description,
  subject: assignments.subject,
  due_date: assignments.due_date,
  created_at: assignments.created_at,
  completedAt,
};

const subjectSummary = (userId: string, visible: SQL) =>
  db
    .select({
      subject: assignments.subject,
      total: sql<number>`count(*)::int`,
      completed: sql<number>`count(${completedAt})::int`,
    })
    .from(assignments)
    .leftJoin(assignmentSubmissions, mine(userId))
    .where(visible)
    .groupBy(assignments.subject)
    .orderBy(asc(assignments.subject));

export const getDashboard = async (req: Request, res: Response) => {
  const scope = await loadScope(req, res);
  if (!scope) return;
  const userId = req.user!.id;
  const visible = visibleTo(scope);
  const base = () => db.select(rowShape).from(assignments).leftJoin(assignmentSubmissions, mine(userId));

  const [[stats], bySubject, dueSoon, overdue, completions] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        completed: sql<number>`count(${completedAt})::int`,
        overdue: sql<number>`(count(*) filter (where ${completedAt} is null and ${assignments.due_date} < now()))::int`,
        dueSoon: sql<number>`(count(*) filter (where ${completedAt} is null and ${assignments.due_date} >= now() and ${assignments.due_date} < now() + interval '7 days'))::int`,
      })
      .from(assignments)
      .leftJoin(assignmentSubmissions, mine(userId))
      .where(visible),
    subjectSummary(userId, visible),
    base()
      .where(and(visible, isNull(completedAt), gte(assignments.due_date, sql`now()`), lt(assignments.due_date, sql`now() + interval '7 days'`)))
      .orderBy(asc(assignments.due_date))
      .limit(6),
    base()
      .where(and(visible, isNull(completedAt), lt(assignments.due_date, sql`now()`)))
      .orderBy(asc(assignments.due_date))
      .limit(5),
    db
      .select({ at: completedAt })
      .from(assignmentSubmissions)
      .where(and(eq(assignmentSubmissions.userId, userId), gte(completedAt, sql`now() - interval '14 days'`))),
  ]);

  res.json({
    stats: {
      total: stats.total,
      completed: stats.completed,
      pending: stats.total - stats.completed,
      overdue: stats.overdue,
      dueSoon: stats.dueSoon,
    },
    dueSoon,
    overdue,
    bySubject,
    recentCompletions: completions.map((c) => c.at), // browser bins these by local day
  });
};

export const getSubjects = async (req: Request, res: Response) => {
  const scope = await loadScope(req, res);
  if (!scope) return;
  res.json(await subjectSummary(req.user!.id, visibleTo(scope)));
};

const listQuery = z.object({
  subject: z.string().trim().min(1).optional(),
  status: z.enum(["all", "pending", "completed", "overdue"]).default("all"),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const listAssignments = async (req: Request, res: Response) => {
  const scope = await loadScope(req, res);
  if (!scope) return;
  const parsed = listQuery.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ message: "Invalid query" });
  const { subject, status, search, page, pageSize } = parsed.data;
  const userId = req.user!.id;

  const statusCond = {
    all: undefined,
    pending: isNull(completedAt),
    completed: isNotNull(completedAt),
    overdue: and(isNull(completedAt), lt(assignments.due_date, sql`now()`)),
  }[status];

  const where = and(
    visibleTo(scope),
    subject ? eq(assignments.subject, subject) : undefined,
    search ? ilike(assignments.title, `%${search.replace(/[\\%_]/g, "\\$&")}%`) : undefined,
    statusCond
  );

  // pending/overdue: most urgent first; completed: latest first; all: newest first
  const order: SQL[] =
    status === "completed"
      ? [desc(completedAt)]
      : status === "all"
        ? [desc(assignments.created_at)]
        : [sql`${assignments.due_date} asc nulls last`];

  const [data, [{ total }]] = await Promise.all([
    db
      .select(rowShape)
      .from(assignments)
      .leftJoin(assignmentSubmissions, mine(userId))
      .where(where)
      .orderBy(...order, asc(assignments.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(assignments)
      .leftJoin(assignmentSubmissions, mine(userId))
      .where(where),
  ]);

  res.json({ data, total, page, pageSize });
};

export const setCompletion = async (req: Request, res: Response) => {
  const scope = await loadScope(req, res);
  if (!scope) return;
  const id = z.coerce.number().int().positive().safeParse(req.params.id);
  const body = z.object({ completed: z.boolean() }).safeParse(req.body);
  if (!id.success || !body.success) return res.status(400).json({ message: "Invalid request" });

  // A student can only act on assignments that are visible to them
  const [a] = await db
    .select({ id: assignments.id })
    .from(assignments)
    .where(and(eq(assignments.id, id.data), visibleTo(scope)));
  if (!a) return res.status(404).json({ message: "Assignment not found" });

  const userId = req.user!.id;
  if (body.data.completed) {
    await db.insert(assignmentSubmissions).values({ userId, assignmentId: a.id }).onConflictDoNothing();
  } else {
    await db
      .delete(assignmentSubmissions)
      .where(and(eq(assignmentSubmissions.userId, userId), eq(assignmentSubmissions.assignmentId, a.id)));
  }
  res.json({ id: a.id, completed: body.data.completed });
};