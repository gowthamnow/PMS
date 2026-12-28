import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  useDroppable,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { api } from '../lib/api';
import { Task, TaskStatus } from '../types';
import { KANBAN_COLUMNS, STATUS_LABELS } from '../lib/constants';
import { TaskCard } from '../components/tasks/TaskCard';
import { TaskFilters, TaskFilterValues } from '../components/tasks/TaskFilters';
import { TaskModal, TaskFormData } from '../components/tasks/TaskModal';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { cn } from '../lib/utils';
import { Plus, ListFilter, ArrowLeft, Inbox } from 'lucide-react';
import toast from 'react-hot-toast';

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  onAddTask?: () => void;
  onTaskClick?: (task: Task) => void;
}

const COLUMN_META: Record<TaskStatus, { dot: string; headerTint: string; badge: string }> = {
  TODO: {
    dot: 'bg-slate-400',
    headerTint: 'bg-slate-500/[0.04]',
    badge: 'text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/20',
  },
  IN_PROGRESS: {
    dot: 'bg-blue-500',
    headerTint: 'bg-blue-500/[0.05]',
    badge: 'text-blue-700 dark:text-blue-300 bg-blue-500/10 border-blue-500/20',
  },
  IN_REVIEW: {
    dot: 'bg-violet-500',
    headerTint: 'bg-violet-500/[0.05]',
    badge: 'text-violet-700 dark:text-violet-300 bg-violet-500/10 border-violet-500/20',
  },
  BLOCKED: {
    dot: 'bg-rose-500',
    headerTint: 'bg-rose-500/[0.05]',
    badge: 'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/20',
  },
  DONE: {
    dot: 'bg-emerald-500',
    headerTint: 'bg-emerald-500/[0.05]',
    badge: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20',
  },
};

const KanbanColumn: React.FC<KanbanColumnProps> = ({
  id,
  title,
  tasks,
  onAddTask,
  onTaskClick,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id });
  const meta = COLUMN_META[id];

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex flex-col min-w-[276px] w-[280px] shrink-0 flex-1 bg-surface-subtle/60 border border-border rounded-2xl max-h-[calc(100vh-240px)] overflow-hidden transition-all duration-150',
        isOver && 'border-copper-600/60 ring-2 ring-copper-600/15 bg-copper-50/25'
      )}
    >
      {/* Column Header */}
      <div
        className={cn(
          'px-3.5 py-3 bg-surface border-b border-border flex items-center justify-between',
          meta.headerTint
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn('w-2 h-2 rounded-full shrink-0 ring-4 ring-surface', meta.dot)} />
          <h4 className="text-xs font-semibold text-text-primary tracking-tight truncate">
            {title}
          </h4>
          <span
            className={cn(
              'font-mono tabular-nums text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full border leading-none',
              meta.badge
            )}
          >
            {tasks.length}
          </span>
        </div>
        {onAddTask && (
          <button
            type="button"
            onClick={onAddTask}
            className="p-1 rounded-lg text-text-muted hover:text-copper-700 hover:bg-copper-50 transition-colors"
            title={`Add task in ${title}`}
            aria-label={`Add task in ${title}`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Task List */}
      <div className="p-2.5 flex-1 overflow-y-auto flex flex-col gap-2.5">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div className="py-10 px-3 flex flex-col items-center justify-center gap-1.5 text-center text-[11px] text-text-muted border border-dashed border-border-strong/60 rounded-xl bg-surface/40">
            <Inbox className="w-4 h-4 opacity-40" />
            <span>Drop tasks here</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const TaskBoardPage: React.FC = () => {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [targetColumnStatus, setTargetColumnStatus] = useState<TaskStatus>('TODO');

  const [filters, setFilters] = useState<TaskFilterValues>({
    search: '',
    status: [],
    priority: [],
    assignee_id: '',
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  // 1. Fetch Project
  const { data: project } = useQuery({
    queryKey: ['projects', projectId],
    queryFn: () => api.projects.getProject(projectId!),
    enabled: !!projectId,
  });

  // 2. Fetch Tasks
  const {
    data: tasksData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['tasks', { project_id: projectId, ...filters }],
    queryFn: () =>
      api.tasks.getTasks({
        project_id: projectId,
        search: filters.search || undefined,
        status: filters.status.length > 0 ? filters.status : undefined,
        priority: filters.priority.length > 0 ? filters.priority : undefined,
        assignee_id: filters.assignee_id || undefined,
        page: 1,
        page_size: 100,
      }),
    enabled: !!projectId,
  });

  // 3. Fetch Users for filters
  const { data: usersData } = useQuery({
    queryKey: ['users', { page: 1, page_size: 100 }],
    queryFn: () => api.users.getUsers(1, 100),
  });

  // Status mutation with optimistic update
  const statusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      api.tasks.updateTaskStatus(taskId, status),
    onMutate: async ({ taskId, status }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      const previous = queryClient.getQueryData(['tasks', { project_id: projectId, ...filters }]);

      queryClient.setQueryData(
        ['tasks', { project_id: projectId, ...filters }],
        (old: any) => {
          if (!old?.items) return old;
          return {
            ...old,
            items: old.items.map((t: Task) => (t.id === taskId ? { ...t, status } : t)),
          };
        }
      );

      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ['tasks', { project_id: projectId, ...filters }],
          context.previous
        );
      }
      toast.error('Failed to update task status');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'stats'] });
    },
  });

  // Task creation mutation
  const createTaskMutation = useMutation({
    mutationFn: (payload: TaskFormData) => api.tasks.createTask(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setIsTaskModalOpen(false);
      toast.success('Task added');
    },
    onError: () => toast.error('Failed to create task'),
  });

  const allTasks: Task[] = tasksData?.items || [];

  const handleDragStart = (event: DragStartEvent) => {
    const task = allTasks.find((t) => t.id === event.active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    let targetStatus: TaskStatus | undefined;

    if (KANBAN_COLUMNS.includes(overId as TaskStatus)) {
      targetStatus = overId as TaskStatus;
    } else {
      const overTask = allTasks.find((t) => t.id === overId);
      if (overTask) targetStatus = overTask.status;
    }

    if (targetStatus) {
      const currentTask = allTasks.find((t) => t.id === taskId);
      if (currentTask && currentTask.status !== targetStatus) {
        statusMutation.mutate({ taskId, status: targetStatus });
      }
    }
  };

  if (error) {
    return (
      <ErrorState
        title="Could not load Kanban Board"
        message="Please check your connection and try again."
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5 h-full animate-fade-in">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={`/projects/${projectId}`}
            className="p-2 rounded-xl border border-border bg-surface hover:bg-surface-hover hover:border-border-strong text-text-muted hover:text-text-primary transition-all shadow-subtle shrink-0"
            title="Back to Project Overview"
            aria-label="Back to Project Overview"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-text-muted shrink-0">Board /</span>
              <h1 className="text-lg font-semibold text-text-primary tracking-tight truncate">
                {project?.name || 'Project'}
              </h1>
              <span className="hidden sm:inline-flex font-mono tabular-nums text-[10.5px] font-semibold text-text-secondary bg-surface border border-border px-2 py-0.5 rounded-full">
                {allTasks.length}
              </span>
            </div>
            <p className="text-[11px] text-text-muted mt-0.5">
              Drag tasks across workflow stages to update status in real time
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to={`/projects/${projectId}?tab=tasks`}>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ListFilter className="w-3.5 h-3.5" />}
            >
              List View
            </Button>
          </Link>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setTargetColumnStatus('TODO');
              setIsTaskModalOpen(true);
            }}
          >
            New Task
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <TaskFilters
        filters={filters}
        onChange={setFilters}
        users={usersData?.items || []}
      />

      {/* Kanban Board Container */}
      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 bg-surface rounded-2xl border border-border">
          <Spinner size="lg" />
          <p className="text-xs text-text-muted">Loading workflow board...</p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveTask(null)}
        >
          <div className="flex gap-3.5 overflow-x-auto pb-4 pt-1">
            {KANBAN_COLUMNS.map((columnStatus) => {
              const columnTasks = allTasks.filter((t) => t.status === columnStatus);
              return (
                <KanbanColumn
                  key={columnStatus}
                  id={columnStatus}
                  title={STATUS_LABELS[columnStatus]}
                  tasks={columnTasks}
                  onAddTask={() => {
                    setTargetColumnStatus(columnStatus);
                    setIsTaskModalOpen(true);
                  }}
                  onTaskClick={(t) => navigate(`/tasks/${t.id}`)}
                />
              );
            })}
          </div>

          <DragOverlay>
            {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Create Task Modal */}
      {project && (
        <TaskModal
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
          onSubmit={async (data) => {
            await createTaskMutation.mutateAsync(data);
          }}
          projects={[project]}
          users={usersData?.items || []}
          defaultProjectId={project.id}
          defaultStatus={targetColumnStatus}
        />
      )}
    </div>
  );
};
