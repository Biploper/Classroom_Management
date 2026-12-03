import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DialogFooter } from '@/components/ui/dialog'
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { SECTION_OPTIONS, assignmentSchema, type AssignmentFormValues } from '../schema'

interface AssignmentFormProps {
  defaultValues?: Partial<AssignmentFormValues>
  submitLabel: string
  onSubmit: (values: AssignmentFormValues) => Promise<void>
  onCancel: () => void
}

const AssignmentForm = ({ defaultValues, submitLabel, onSubmit, onCancel }: AssignmentFormProps) => {
  const form = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      title: '',
      description: '',
      due_date: '',
      subject: '',
      course: '',
      sections: [],
      ...defaultValues,
    },
  })
  const { isSubmitting } = form.formState

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-5'>
        <FormField
          control={form.control}
          name='title'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder='e.g. Chapter 4 problem set' autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className='grid gap-5 sm:grid-cols-2'>
          <FormField
            control={form.control}
            name='subject'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Subject</FormLabel>
                <FormControl>
                  <Input placeholder='e.g. Mathematics' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='course'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Course</FormLabel>
                <FormControl>
                  <Input placeholder='e.g. Science' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name='sections'
          render={({ field }) => {
            const allSelected = field.value.length === SECTION_OPTIONS.length
            return (
              <FormItem>
                <div className='flex items-center justify-between'>
                  <FormLabel>Sections</FormLabel>
                  <button
                    type='button'
                    className='text-xs font-medium text-primary hover:underline'
                    onClick={() => field.onChange(allSelected ? [] : [...SECTION_OPTIONS])}
                  >
                    {allSelected ? 'Clear all' : 'Select all'}
                  </button>
                </div>
                <div className='flex flex-wrap gap-2'>
                  {SECTION_OPTIONS.map((s) => (
                    <label
                      key={s}
                      className='flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent'
                    >
                      <Checkbox
                        checked={field.value.includes(s)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked
                              ? SECTION_OPTIONS.filter((o) => o === s || field.value.includes(o))
                              : field.value.filter((v) => v !== s),
                          )
                        }
                      />
                      Section {s}
                    </label>
                  ))}
                </div>
                <FormDescription>Only students in the selected sections will see this assignment.</FormDescription>
                <FormMessage />
              </FormItem>
            )
          }}
        />

        <FormField
          control={form.control}
          name='description'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={4} placeholder='Instructions, links, grading notes...' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='due_date'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Due date</FormLabel>
              <FormControl>
                <Input type='datetime-local' {...field} />
              </FormControl>
              <FormDescription>Leave empty if there is no deadline.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter className='gap-2'>
          <Button type='button' variant='outline' onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type='submit' disabled={isSubmitting}>
            {isSubmitting && <Loader2 className='h-4 w-4 animate-spin' />}
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}

export default AssignmentForm