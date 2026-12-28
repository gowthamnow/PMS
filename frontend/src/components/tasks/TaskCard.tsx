import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Priority, Task } from '../../types';
import { PriorityBadge } from './PriorityBadge';
import { Avatar } from '../ui/Avatar';
import { formatDate, isOverdue, isDueSoon, cn } from '../../lib/utils';
import { GitCommit, MessageSquare, Calendar, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface TaskCardProps {
  task: Task;
  onClick?: (task: Task) => void;
  isOverlay?: boolean;
}

const PRIORITY_STRIPE: Record<Priority, string> = {
  CRITICAL: 'border-l-rose-500',
  HIGH: 'border-l-amber-500',
  MEDIUM: 'border-l-blue-500',
  LOW: 'border-l-slate-400/70 dark:border-l-slate-600',
};

export const TaskCard: React.FC<TaskCardProps> = ({ task, onClick, isOverlay = false }) => {
  const navigate = useNavigate();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { task },
    disabled: isOverlay,
  });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  const overdue = isOverdue(task.due_date, task.status);
  const dueSoon = isDueSoon(task.due_date, task.status);
  const isAiAssigned =
    task.assignee?.username === 'ai_engineer' ||
    Boolean(task.assignee?.full_name?.toLowerCase().includes('gemini'));

  const handleClick = () => {
    if (onClick) {
      onClick(task);
    } else {
      navigate(`/tasks/${task.id}`);
    }
  };

  const taskCode = task.task_number
    ? task.task_number.toString().padStart(3, '0')
    : task.id
    ? task.id.slice(0, 6)
    : '000';

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      onClick={isOverlay ? undefined : handleClick}
      className={cn(
        'group bg-surface border border-border border-l-[3px] rounded-xl p-3.5 shadow-subtle',
        'hover:border-copper-600/35 hover:shadow-card hover:-translate-y-[1px]',
        'transition-all duration-150 cursor-grab active:cursor-grabbing select-none flex flex-col gap-2.5',
        PRIORITY_STRIPE[task.priority] || PRIORITY_STRIPE.MEDIUM,
        isDragging && 'opacity-35 border-dashed border-copper-600 shadow-none translate-y-0',
        isOverlay &&
          'border-copper-600/70 shadow-elevated ring-2 ring-copper-600/20 rotate-[1.25deg] scale-[1.02]'
      )}
    >
      {/* Top row: Task number & priority */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-mono tabular-nums text-[11px] font-medium text-text-muted group-hover:text-copper-700 transition-colors">
            ENG-{taskCode}
          </span>
          {isAiAssigned && (
            <span
              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-copper-800 bg-copper-50 px-1.5 py-0.5 rounded-md border border-copper-600/20"
              title="Assigned to AI Engineer"
            >
              <Sparkles className="w-2.5 h-2.5 text-copper-600" />
              AI
            </span>
          )}
        </div>
        <PriorityBadge priority={task.priority} size="sm" />
      </div>

      {/* Task title */}
      <h4 className="text-[12.5px] font-medium text-text-primary leading-snug line-clamp-2 group-hover:text-text-primary">
        {task.title}
      </h4>

      {/* Bottom row: Indicators & Assignee */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60 text-[11px]">
        <div className="flex items-center gap-2.5">
          {task.due_date && (
            <div
              className={cn(
                'inline-flex items-center gap-1 tabular-nums px-1.5 py-0.5 rounded-md',
                overdue
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium'
                  : dueSoon
                  ? 'bg-copper-50 text-copper-700 font-medium'
                  : 'text-text-muted'
              )}
              title={overdue ? 'Overdue' : dueSoon ? 'Due soon' : 'Due date'}
            >
              <Calendar className="w-3 h-3 shrink-0" />
              <span>{formatDate(task.due_date, 'MMM d')}</span>
            </div>
          )}

          {task.git_refs && task.git_refs.length > 0 && (
            <div
              className="flex items-center gap-1 text-text-secondary tabular-nums"
              title={`${task.git_refs.length} linked commit(s) / PR(s)`}
            >
              <GitCommit className="w-3 h-3 text-copper-600 shrink-0" />
              <span className="font-mono text-[10px]">{task.git_refs.length}</span>
            </div>
          )}

          {task.comment_count !== undefined && task.comment_count > 0 && (
            <div
              className="flex items-center gap-1 text-text-muted tabular-nums"
              title={`${task.comment_count} comment(s)`}
            >
              <MessageSquare className="w-3 h-3 shrink-0" />
              <span className="font-mono text-[10px]">{task.comment_count}</span>
            </div>
          )}
        </div>

        <div className="shrink-0" title={task.assignee ? task.assignee.full_name : 'Unassigned'}>
          {task.assignee ? (
            <Avatar name={task.assignee.full_name} size="xs" />
          ) : (
            <div className="w-5 h-5 rounded-full border border-dashed border-border-strong bg-surface-subtle flex items-center justify-center text-[9px] text-text-muted">
              —
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
