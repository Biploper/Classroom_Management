import type { ColumnDef } from '@tanstack/react-table'
import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { DataTableSorter } from '@/components/refine-ui/data-table/data-table-sorter'
import { formatDate, formatDateTime } from '@/lib/assignment-status'
import type { Assignment } from '@/types/assignment'
import AssignmentStatusBadge from './AssignmentStatusBadge'
import { Badge } from '@/components/ui/badge'

interface ColumnHandlers {
  onView: (assignment: Assignment) => void
  onEdit: (assignment: Assignment) => void
  onDelete: (assignment: Assignment) => void
}

export const getAssignmentColumns = ({ onView, onEdit, onDelete }: ColumnHandlers): ColumnDef<Assignment>[] => [
  {
    id: 'title',
    accessorKey: 'title',
    header: ({ column }) => (
      <div className='flex items-center gap-1'>
        <span>Assignments</span>
        <DataTableSorter column={column} aria-label='Sort by assignment' />
      </div>
    ),
    cell: ({ row }) => {
      const a = row.original
      return (
        <button type='button' onClick={() => onView(a)} className='block max-w-[240px] text-left sm:max-w-sm'>
          <p className='truncate font-medium text-foreground hover:underline'>{a.title}</p>
          {a.description && <p className='truncate text-xs text-muted-foreground'>{a.description}</p>}
        </button>
      )
    },
  },
    {
    id: 'subject',
    header: 'Subject',
    enableSorting: false,
    cell: ({ row }) => (
      <div>
        <p className='font-medium'>{row.original.subject}</p>
        <p className='text-xs text-muted-foreground'>{row.original.course}</p>
      </div>
    ),
  },
  {
    id: 'sections',
    header: 'Sections',
    enableSorting: false,
    cell: ({ row }) => (
      <div className='flex flex-wrap gap-1'>
        {row.original.sections.length === 0 ? (
          <span className='text-xs text-muted-foreground'>None</span>
        ) : (
          row.original.sections.map((s) => (
            <Badge key={s} variant='secondary'>{s}</Badge>
          ))
        )}
      </div>
    ),
  },
  {
    id: 'status',
    header: 'Status',
    enableSorting: false,
    cell: ({ row }) => <AssignmentStatusBadge dueDate={row.original.due_date} />,
  },
  {
    id: 'due_date',
    accessorKey: 'due_date',
    header: ({ column }) => (
      <div className='flex items-center gap-1'>
        <span>Due date</span>
        <DataTableSorter column={column} aria-label='Sort by due date' />
      </div>
    ),
    cell: ({ row }) => {
      const due = row.original.due_date
      return <span className='whitespace-nowrap text-muted-foreground'>{due ? formatDateTime(due) : '—'}</span>
    },
  },
  {
    id: 'created_at',
    accessorKey: 'created_at',
    header: ({ column }) => (
      <div className='flex items-center gap-1'>
        <span>Created</span>
        <DataTableSorter column={column} aria-label='Sort by created date' />
      </div>
    ),
    cell: ({ row }) => (
      <span className='whitespace-nowrap text-muted-foreground'>{formatDate(row.original.created_at)}</span>
    ),
  },
  {
    id: 'actions',
    header: () => <span>Actions</span>,
    enableSorting: false,
    cell: ({ row }) => {
      const a = row.original
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant='ghost' size='icon' className='h-8 w-8' aria-label='Open actions'>
              <MoreHorizontal className='h-4 w-4' />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem onClick={() => onView(a)}>
              <Eye className='h-4 w-4' /> View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEdit(a)}>
              <Pencil className='h-4 w-4' /> Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(a)}
              className='text-destructive focus:text-destructive'
            >
              <Trash2 className='h-4 w-4' /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]
