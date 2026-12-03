export interface StudentAssignment {
  id: number
  title: string
  description: string | null
  subject: string
  due_date: string | null
  created_at: string
  completedAt: string | null
}

export interface SubjectSummary {
  subject: string
  total: number
  completed: number
}

export interface DashboardData {
  stats: { total: number; completed: number; pending: number; overdue: number; dueSoon: number }
  dueSoon: StudentAssignment[]
  overdue: StudentAssignment[]
  bySubject: SubjectSummary[]
  recentCompletions: string[]
}

export interface AssignmentsPage {
  data: StudentAssignment[]
  total: number
  page: number
  pageSize: number
}