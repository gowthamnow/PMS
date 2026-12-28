import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '../../types';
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
        'bg-surface border border-border rounded-lg p-3 shadow-subtle hover:border-border-strong hover:shadow-card transition-all cursor-grab active:cursor-grabbing select-none flex flex-col gap-2.5',
        isDragging && 'opacity-40 border-dashed border-copper-600',
        isOverlay && 'border-copper-600 shadow-elevated ring-1 ring-copper-600/30 rotate-1'
      )}
    >
      {/* Top row: Task number & priority */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-mono tabular-nums text-[11px] font-medium text-text-muted">
            ENG-{taskCode}
          </span>
          {isAiAssigned && (
            <span
              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-copper-800 bg-copper-50 px-1.5 py-0.5 rounded border border-copper-600/20"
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
      <h4 className="text-xs font-medium text-text-primary leading-snug line-clamp-2">
        {task.title}
      </h4>

      {/* Bottom row: Indicators & Assignee */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/70 text-[11px]">
        <div className="flex items-center gap-2.5">
          {task.due_date && (
            <div
              className={cn(
                'flex items-center gap-1 tabular-nums',
                overdue
                  ? 'text-red-600 dark:text-red-400 font-medium'
                  : dueSoon
                  ? 'text-copper-700 font-medium'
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
              className="flex items-center gap-0.5 text-text-secondary tabular-nums"
              title={`${task.git_refs.length} linked commit(s) / PR(s)`}
            >
              <GitCommit className="w-3 h-3 text-copper-600 shrink-0" />
              <span className="font-mono text-[10px]">{task.git_refs.length}</span>
            </div>
          )}

          {task.comment_count !== undefined && task.comment_count > 0 && (
            <div
              className="flex items-center gap-0.5 text-text-muted tabular-nums"
              title={`${task.comment_count} comment(s)`}
            >
              <MessageSquare className="w-3 h-3 shrink-0" />
              <span className="font-mono text-[10px]">{task.comment_count}</span>
            </div>
          )}
        </div>

        <div className="shrink-0">
          {task.assignee ? (
            <Avatar name={task.assignee.full_name} size="xs" />
          ) : (
            <div
              className="w-5 h-5 rounded-full border border-dashed border-border-strong flex items-center justify-center text-[9px] text-text-muted"
              title="Unassigned"
            >
              —
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
