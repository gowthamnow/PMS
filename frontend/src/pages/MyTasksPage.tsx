import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Priority, TaskStatus } from '../types';
import { TaskRow } from '../components/tasks/TaskRow';
import { TaskFilters, TaskFilterValues } from '../components/tasks/TaskFilters';
import { TaskModal, TaskFormData } from '../components/tasks/TaskModal';
import { StatusBadge } from '../components/tasks/StatusBadge';
import { PriorityBadge } from '../components/tasks/PriorityBadge';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate, formatDuration, isOverdue, isDueSoon, cn } from '../lib/utils';
import { Plus, LayoutGrid, List, Calendar, Clock, ArrowUpRight } from 'lucide-react';
import toast from 'react-hot-toast';

const PRIORITY_TOP_BORDER: Record<Priority, string> = {
  CRITICAL: 'border-t-rose-500',
  HIGH: 'border-t-amber-500',
  MEDIUM: 'border-t-blue-500',
  LOW: 'border-t-slate-400/70 dark:border-t-slate-600',
};

const QUICK_STATUS_CHIPS: { key: TaskStatus | 'ALL'; label: string; dot: string }[] = [
  { key: 'ALL', label: 'All', dot: 'bg-text-muted' },
  { key: 'IN_PROGRESS', label: 'In Progress', dot: 'bg-blue-500' },
  { key: 'IN_REVIEW', label: 'In Review', dot: 'bg-violet-500' },
  { key: 'BLOCKED', label: 'Blocked', dot: 'bg-rose-500' },
  { key: 'DONE', label: 'Done', dot: 'bg-emerald-500' },
];

export const MyTasksPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [scope, setScope] = useState<'my' | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [filters, setFilters] = useState<TaskFilterValues>({
    search: '',
    status: [],
    priority: [],
    assignee_id: '',
  });

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  // Fetch tasks
  const { data, isLoading } = useQuery({
    queryKey: ['tasks', { scope, ...filters, user_id: user?.id }],
    queryFn: () =>
      api.tasks.getTasks({
        assignee_id: scope === 'my' ? user?.id : filters.assignee_id || undefined,
        search: filters.search || undefined,
        status: filters.status.length > 0 ? filters.status : undefined,
        priority: filters.priority.length > 0 ? filters.priority : undefined,
        page: 1,
        page_size: 100,
      }),
  });

  const { data: projectsData } = useQuery({
    queryKey: ['projects', { page: 1, page_size: 50 }],
    queryFn: () => api.projects.getProjects({ page: 1, page_size: 50 }),
  });

  const { data: usersData } = useQuery({
    queryKey: ['users', { page: 1, page_size: 50 }],
    queryFn: () => api.users.getUsers(1, 50),
  });

  const createTaskMutation = useMutation({
    mutationFn: (payload: TaskFormData) => api.tasks.createTask(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setIsTaskModalOpen(false);
      toast.success('Task created');
    },
    onError: () => toast.error('Failed to create task'),
  });

  const tasksList = data?.items || [];

  const handleQuickStatus = (key: TaskStatus | 'ALL') => {
    if (key === 'ALL') {
      setFilters((prev) => ({ ...prev, status: [] }));
    } else {
      setFilters((prev) => ({
        ...prev,
        status: prev.status.length === 1 && prev.status[0] === key ? [] : [key],
      }));
    }
  };

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-border">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
              Engineering Tasks
            </h1>
            {!isLoading && (
              <span className="font-mono tabular-nums text-[11px] font-semibold text-text-secondary bg-surface border border-border px-2.5 py-0.5 rounded-full shadow-subtle">
                {tasksList.length}
              </span>
            )}
          </div>
          <p className="text-xs text-text-secondary mt-1">
            Hardware deliverables, PCB milestones, firmware drivers, and tests across projects.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Scope Toggle */}
          <div className="flex items-center bg-surface-subtle p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                scope === 'all'
                  ? 'bg-surface shadow-subtle text-copper-700 ring-1 ring-border/70'
                  : 'text-text-secondary hover:text-text-primary'
              )}
            >
              All Tasks
            </button>
            <button
              type="button"
              onClick={() => setScope('my')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                scope === 'my'
                  ? 'bg-surface shadow-subtle text-copper-700 ring-1 ring-border/70'
                  : 'text-text-secondary hover:text-text-primary'
              )}
            >
              Assigned to Me
            </button>
          </div>

          {/* View Mode */}
          <div className="flex items-center bg-surface-subtle p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Card Grid View"
              aria-label="Card Grid View"
              className={cn(
                'p-1.5 rounded-lg text-xs transition-all',
                viewMode === 'grid'
                  ? 'bg-surface shadow-subtle text-copper-700 ring-1 ring-border/70'
                  : 'text-text-secondary hover:text-text-primary'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Table List View"
              aria-label="Table List View"
              className={cn(
                'p-1.5 rounded-lg text-xs transition-all',
                viewMode === 'table'
                  ? 'bg-surface shadow-subtle text-copper-700 ring-1 ring-border/70'
                  : 'text-text-secondary hover:text-text-primary'
              )}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsTaskModalOpen(true)}
          >
            Create Task
          </Button>
        </div>
      </div>

      {/* Quick Status Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        {QUICK_STATUS_CHIPS.map((chip) => {
          const isActive =
            chip.key === 'ALL'
              ? filters.status.length === 0
              : filters.status.length === 1 && filters.status[0] === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => handleQuickStatus(chip.key)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap transition-all',
                isActive
                  ? 'bg-copper-600 text-white border-copper-700 shadow-subtle'
                  : 'bg-surface text-text-secondary border-border hover:border-border-strong hover:text-text-primary'
              )}
            >
              <span
                className={cn('w-1.5 h-1.5 rounded-full shrink-0', isActive ? 'bg-white' : chip.dot)}
              />
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <TaskFilters
        filters={filters}
        onChange={setFilters}
        users={usersData?.items || []}
      />

      {/* Content */}
      {isLoading ? (
        <div className="p-16 flex flex-col items-center justify-center gap-3 bg-surface rounded-2xl border border-border shadow-subtle">
          <Spinner size="lg" />
          <p className="text-xs text-text-muted">Loading engineering tasks...</p>
        </div>
      ) : tasksList.length === 0 ? (
        <div className="p-12 bg-surface rounded-2xl border border-border shadow-subtle text-center">
          <EmptyState
            heading="No Tasks Found"
            description={
              scope === 'my'
                ? "You don't have any tasks assigned right now. Switch to 'All Tasks' or create a new task."
                : 'No tasks match the selected filter criteria.'
            }
          />
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tasksList.map((task) => {
            const overdue = isOverdue(task.due_date, task.status);
            const dueSoon = isDueSoon(task.due_date, task.status);
            const taskNum = task.task_number
              ? task.task_number.toString().padStart(3, '0')
              : task.id.slice(0, 6);

            return (
              <div
                key={task.id}
                onClick={() => navigate(`/tasks/${task.id}`)}
                className={cn(
                  'group relative flex flex-col justify-between rounded-2xl border border-border border-t-[3px] bg-surface p-4 shadow-subtle',
                  'hover:shadow-card hover:border-copper-600/35 hover:-translate-y-[1px] transition-all duration-150 cursor-pointer min-h-[196px]',
                  PRIORITY_TOP_BORDER[task.priority] || PRIORITY_TOP_BORDER.MEDIUM
                )}
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-copper-800 bg-copper-50 px-2 py-0.5 rounded-md border border-copper-600/20">
                      ENG-{taskNum}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={task.priority} size="sm" />
                      <div className="w-6 h-6 rounded-lg bg-surface-subtle border border-border flex items-center justify-center text-text-muted group-hover:bg-copper-600 group-hover:border-copper-600 group-hover:text-white transition-colors">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>

                  <h3 className="text-[13px] font-semibold text-text-primary group-hover:text-copper-700 transition-colors line-clamp-2 leading-snug">
                    {task.title}
                  </h3>

                  <div>
                    <StatusBadge status={task.status} size="sm" />
                  </div>
                </div>

                <div className="pt-3 mt-3 border-t border-border/70 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between text-[11px]">
                    {task.due_date ? (
                      <div
                        className={cn(
                          'inline-flex items-center gap-1 tabular-nums px-1.5 py-0.5 rounded-md',
                          overdue
                            ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium'
                            : dueSoon
                            ? 'bg-copper-50 text-copper-700 font-medium'
                            : 'text-text-muted'
                        )}
                      >
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span>{formatDate(task.due_date, 'MMM d, yyyy')}</span>
                      </div>
                    ) : (
                      <span className="text-text-muted">No deadline</span>
                    )}

                    <div className="flex items-center gap-1 text-text-secondary font-mono tabular-nums">
                      <Clock className="w-3 h-3 text-copper-600 shrink-0" />
                      <span>{formatDuration(task.logged_hours || 0)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-0.5">
                    <span className="text-text-muted text-[10px] uppercase tracking-wider font-medium">
                      Assignee
                    </span>
                    {task.assignee ? (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Avatar name={task.assignee.full_name} size="xs" />
                        <span className="font-medium text-text-secondary truncate max-w-[120px]">
                          {task.assignee.full_name}
                        </span>
                      </div>
                    ) : (
                      <span className="text-text-muted">Unassigned</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-subtle/80 font-semibold text-text-muted uppercase tracking-wider text-[10.5px]">
                  <th className="w-10 px-4 py-3 text-center">#</th>
                  <th className="w-24 px-4 py-3">ID</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="w-32 px-4 py-3">Status</th>
                  <th className="w-28 px-4 py-3">Priority</th>
                  <th className="w-40 px-4 py-3">Assignee</th>
                  <th className="w-28 px-4 py-3">Due Date</th>
                  <th className="w-28 px-4 py-3 text-right">Logged</th>
                </tr>
              </thead>
              <tbody>
                {tasksList.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onClick={(t) => navigate(`/tasks/${t.id}`)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Task Creation Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={async (taskData) => {
          await createTaskMutation.mutateAsync(taskData);
        }}
        projects={projectsData?.items || []}
        users={usersData?.items || (user ? [user] : [])}
      />
    </div>
  );
};

export default MyTasksPage;
