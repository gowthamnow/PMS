import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Task, TimeEntry, TaskStatus } from '../../types';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Textarea';
import { MentionTextarea } from '../ui/MentionTextarea';
import { Input } from '../ui/Input';
import { Spinner } from '../ui/Spinner';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';
import {
  formatDate,
  formatRelativeTime,
  formatDuration,
  formatFileSize,
  isOverdue,
} from '../../lib/utils';
import {
  Calendar,
  Clock,
  Trash2,
  Download,
  Send,
  CheckCircle2,
  Edit2,
  AlertTriangle,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';

export interface TaskDetailProps {
  taskId: string;
  onEdit?: (task: Task) => void;
  onClose?: () => void;
}

export const TaskDetail: React.FC<TaskDetailProps> = ({ taskId, onEdit, onClose }) => {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState('');
  const [isLoggingTime, setIsLoggingTime] = useState(false);
  const [logHours, setLogHours] = useState('');
  const [logDate, setLogDate] = useState(new Date().toISOString().slice(0, 10));
  const [logDescription, setLogDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isDelayModalOpen, setIsDelayModalOpen] = useState(false);
  const [delayMessage, setDelayMessage] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const isAdminOrManager = currentUser?.role === 'ADMIN' || currentUser?.role === 'PROJECT_MANAGER';
  const isAdmin = currentUser?.role === 'ADMIN';

  // 1. Fetch Task
  const {
    data: task,
    isLoading: isLoadingTask,
    error: taskError,
  } = useQuery({
    queryKey: ['tasks', taskId],
    queryFn: () => api.tasks.getTask(taskId),
  });

  // 2. Fetch Comments
  const { data: comments = [], isLoading: isLoadingComments } = useQuery({
    queryKey: ['task-comments', taskId],
    queryFn: () => api.tasks.getComments(taskId),
    refetchInterval: 15000,
  });

  // 3. Fetch Time Entries
  const { data: timeEntries = [], isLoading: isLoadingTimeEntries } = useQuery({
    queryKey: ['time-entries', { task_id: taskId }],
    queryFn: () => api.tasks.getTimeEntries({ task_id: taskId }),
  });

  // 4. Fetch Attachments
  const { data: attachments = [], isLoading: isLoadingAttachments } = useQuery({
    queryKey: ['attachments', { task_id: taskId }],
    queryFn: () => api.attachments.getAttachments({ task_id: taskId }),
  });

  // Comment Mutation
  const commentMutation = useMutation({
    mutationFn: (content: string) => api.tasks.addComment(taskId, content),
    onSuccess: () => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['task-comments', taskId] });
      toast.success('Comment posted');
    },
    onError: () => toast.error('Failed to post comment'),
  });

  // Delete Comment / Update Mutation (Admin Only)
  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => api.tasks.deleteComment(taskId, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-comments', taskId] });
      toast.success('Update deleted');
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.detail || 'Failed to delete update';
      toast.error(msg);
    },
  });

  // Log Time Mutation
  const logTimeMutation = useMutation({
    mutationFn: (entry: { task_id: string; duration_hours: number; date: string; description?: string }) =>
      api.tasks.addTimeEntry(entry),
    onSuccess: () => {
      setIsLoggingTime(false);
      setLogHours('');
      setLogDescription('');
      queryClient.invalidateQueries({ queryKey: ['time-entries', { task_id: taskId }] });
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      toast.success('Hours logged');
    },
    onError: () => toast.error('Failed to log time entry'),
  });

  // Delete Time Entry Mutation
  const deleteTimeEntryMutation = useMutation({
    mutationFn: (id: string) => api.tasks.deleteTimeEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time-entries', { task_id: taskId }] });
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      toast.success('Time entry removed');
    },
    onError: () => toast.error('Failed to remove time entry'),
  });

  // Delete Task Mutation (Admin Only)
  const deleteTaskMutation = useMutation({
    mutationFn: () => api.tasks.deleteTask(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Task deleted');
      setIsDeleteModalOpen(false);
      if (onClose) onClose();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to delete task');
    },
  });

  // Status Change Mutation
  const statusMutation = useMutation({
    mutationFn: (newStatus: TaskStatus) => api.tasks.updateTaskStatus(taskId, newStatus),
    onSuccess: (updated, newStatus) => {
      queryClient.setQueryData(['tasks', taskId], updated);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success(`Status updated to ${newStatus.replace('_', ' ')}`);
    },
    onError: () => toast.error('Failed to update status'),
  });

  // Delete Attachment Mutation
  const deleteAttachmentMutation = useMutation({
    mutationFn: (id: string) => api.attachments.deleteAttachment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attachments', { task_id: taskId }] });
      toast.success('Attachment deleted');
    },
    onError: () => toast.error('Failed to delete attachment'),
  });

  // Delay Inquiry Mutation
  const delayInquiryMutation = useMutation({
    mutationFn: (msg: string) => api.tasks.sendDelayInquiry(taskId, msg),
    onSuccess: (res: any) => {
      setIsDelayModalOpen(false);
      setDelayMessage('');
      queryClient.invalidateQueries({ queryKey: ['task-comments', taskId] });
      toast.success(res.message || 'Delay inquiry email dispatched with managers in CC');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to dispatch delay inquiry');
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File size exceeds 25 MB limit.');
      return;
    }

    try {
      setIsUploading(true);
      await api.attachments.uploadAttachment(taskId, file);
      queryClient.invalidateQueries({ queryKey: ['attachments', { task_id: taskId }] });
      toast.success('File uploaded');
    } catch {
      toast.error('Failed to upload file');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  if (isLoadingTask) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-3 bg-surface rounded-xl border border-border">
        <Spinner size="lg" />
        <p className="text-xs text-text-muted">Loading engineering task details...</p>
      </div>
    );
  }

  if (taskError || !task) {
    return (
      <div className="p-8 bg-surface rounded-xl border border-border">
        <EmptyState
          heading="Task Not Found"
          description="Could not locate task or you may not have permission to view it."
        />
      </div>
    );
  }

  const overdue = isOverdue(task.due_date, task.status);
  const safeTimeEntries: TimeEntry[] = Array.isArray(timeEntries)
    ? timeEntries
    : (timeEntries as any)?.items || [];
  const totalLogged = safeTimeEntries.reduce(
    (sum, item) => sum + (Number(item.duration_hours) || 0),
    0
  );
  const taskCode = task.task_number
    ? task.task_number.toString().padStart(3, '0')
    : task.id
    ? task.id.slice(0, 6)
    : '000';

  return (
    <div className="w-full bg-surface border border-border rounded-xl shadow-card overflow-hidden flex flex-col">
      {/* Header Banner */}
      <div className="px-6 py-4 border-b border-border bg-surface-subtle/60 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="font-mono tabular-nums text-xs font-semibold text-copper-800 bg-copper-50 px-2.5 py-1 rounded-md border border-copper-600/20">
            ENG-{taskCode}
          </span>
          <StatusBadge status={task.status} size="md" />
          <PriorityBadge priority={task.priority} size="md" />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isAdminOrManager && task.assignee && (
            <Button
              variant="secondary"
              size="sm"
              className="bg-red-500/10 hover:bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/20"
              leftIcon={<AlertTriangle className="w-3.5 h-3.5" />}
              onClick={() => setIsDelayModalOpen(true)}
              title="Send an email to assignee asking why task is delayed"
            >
              Delay Inquiry
            </Button>
          )}

          {onEdit && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Edit2 className="w-3.5 h-3.5" />}
              onClick={() => onEdit(task)}
            >
              Edit
            </Button>
          )}

          {isAdmin && (
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => setIsDeleteModalOpen(true)}
              title="Permanently Delete Task (Admin Only)"
            >
              Delete
            </Button>
          )}

          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-border">
        {/* Left Column (2/3): Content, Specs, Comments */}
        <div className="lg:col-span-2 p-6 flex flex-col gap-6">
          {/* Title */}
          <div>
            <h2 className="text-lg font-semibold text-text-primary tracking-tight leading-snug">
              {task.title}
            </h2>
            {task.project && (
              <p className="text-xs text-text-muted mt-1">
                Project:{' '}
                <span className="font-medium text-text-secondary">{task.project.name}</span>
              </p>
            )}
          </div>

          {/* Description */}
          <div className="flex flex-col gap-2">
            <h4 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Technical Description &amp; Scope
            </h4>
            <div className="text-xs text-text-primary leading-relaxed bg-surface-subtle p-4 rounded-lg border border-border whitespace-pre-wrap">
              {task.description || (
                <span className="text-text-muted italic">No description provided.</span>
              )}
            </div>
          </div>

          {/* Acceptance Criteria */}
          <div className="flex flex-col gap-2">
            <h4 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-copper-600" />
              Acceptance Criteria &amp; Test Specs
            </h4>
            <div className="text-[11px] text-text-primary leading-relaxed bg-copper-50/40 p-4 rounded-lg border border-copper-600/20 whitespace-pre-wrap font-mono">
              {task.acceptance_criteria || (
                <span className="text-text-muted font-sans text-xs italic">
                  No test criteria set.
                </span>
              )}
            </div>
          </div>

          {/* Comments and Progress Logs Stream */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider tabular-nums">
              Bench Notes &amp; Updates ({comments.length})
            </h4>

            <div className="flex flex-col gap-2">
              <MentionTextarea
                placeholder="Document test progress, pinout measurements, or roadblocks (type @ to mention teammate)..."
                value={commentText}
                onValueChange={setCommentText}
                rows={3}
              />
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                  disabled={!commentText.trim()}
                  isLoading={commentMutation.isPending}
                  onClick={() => commentMutation.mutate(commentText)}
                >
                  Post Update
                </Button>
              </div>
            </div>

            {isLoadingComments ? (
              <div className="py-6 text-center">
                <Spinner size="sm" />
              </div>
            ) : comments.length === 0 ? (
              <p className="text-xs text-text-muted py-4 text-center border border-dashed border-border rounded-lg">
                No comments logged yet.
              </p>
            ) : (
              <div className="divide-y divide-border border border-border rounded-lg bg-surface overflow-hidden text-xs">
                {comments.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 flex flex-col gap-1.5 hover:bg-surface-hover/50 transition-colors group"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-2">
                        <Avatar name={c.user?.full_name || 'Engineer'} size="xs" />
                        <span className="font-semibold text-text-primary">
                          {c.user?.full_name || c.user?.username}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-text-muted tabular-nums">
                          {formatRelativeTime(c.created_at)}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this update?')) {
                                deleteCommentMutation.mutate(c.id);
                              }
                            }}
                            disabled={deleteCommentMutation.isPending}
                            className="p-1 text-text-muted hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                            title="Delete update (Admin only)"
                            aria-label="Delete update"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-text-primary whitespace-pre-wrap leading-relaxed pl-7">
                      {c.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1/3): Metadata, Time Entries & Attachments */}
        <div className="p-6 flex flex-col gap-5 bg-surface-subtle/30">
          {/* Status Quick Changer */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Status Pipeline
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'] as TaskStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate(st)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium border text-left transition-all ${
                    task.status === st
                      ? 'bg-copper-600 text-white border-copper-700 shadow-subtle'
                      : 'bg-surface text-text-secondary border-border hover:bg-surface-hover hover:text-text-primary'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <hr className="border-border" />

          {/* Assignee Details */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Assigned Engineer
            </span>
            {task.assignee ? (
              <div className="flex items-center gap-2.5 p-2.5 bg-surface rounded-lg border border-border">
                <Avatar name={task.assignee.full_name || task.assignee.username} size="sm" />
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-text-primary truncate">
                    {task.assignee.full_name || task.assignee.username}
                  </span>
                  <span className="text-[11px] text-text-muted truncate">
                    {task.assignee.email}
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-xs text-text-muted">Unassigned</span>
            )}
          </div>

          {/* Dates & Deadlines */}
          <div className="flex flex-col gap-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-text-muted flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Due Date</span>
              </span>
              <span
                className={`font-mono tabular-nums font-medium ${
                  overdue ? 'text-red-600 dark:text-red-400' : 'text-text-primary'
                }`}
              >
                {task.due_date ? formatDate(task.due_date) : '—'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-text-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Estimated</span>
              </span>
              <span className="font-mono tabular-nums text-text-primary">
                {task.estimated_hours ? formatDuration(task.estimated_hours) : '0h'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-text-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-copper-600" />
                <span>Logged</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-copper-700">
                {totalLogged.toFixed(1)}h
              </span>
            </div>
          </div>

          <hr className="border-border" />

          {/* Timesheet Quick Logger & History */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider tabular-nums">
                Work Hours ({safeTimeEntries.length})
              </span>
              <button
                type="button"
                onClick={() => setIsLoggingTime(!isLoggingTime)}
                className="text-xs font-medium text-copper-700 hover:text-copper-800 transition-colors"
              >
                {isLoggingTime ? 'Cancel' : '+ Log Hours'}
              </button>
            </div>

            {isLoggingTime && (
              <div className="p-3 bg-surface border border-border rounded-lg flex flex-col gap-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Hours"
                    type="number"
                    step="0.25"
                    min="0.25"
                    placeholder="2.5"
                    value={logHours}
                    onChange={(e) => setLogHours(e.target.value)}
                  />
                  <Input
                    label="Date"
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                  />
                </div>
                <Input
                  label="Bench Notes"
                  placeholder="Soldering, scope testing..."
                  value={logDescription}
                  onChange={(e) => setLogDescription(e.target.value)}
                />
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!logHours || parseFloat(logHours) <= 0}
                  isLoading={logTimeMutation.isPending}
                  onClick={() =>
                    logTimeMutation.mutate({
                      task_id: taskId,
                      duration_hours: parseFloat(logHours),
                      date: logDate,
                      description: logDescription,
                    })
                  }
                >
                  Record Hours
                </Button>
              </div>
            )}

            {isLoadingTimeEntries ? (
              <div className="py-2 flex justify-center">
                <Spinner size="sm" />
              </div>
            ) : safeTimeEntries.length > 0 ? (
              <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-0.5">
                {safeTimeEntries.slice(0, 8).map((entry) => (
                  <div
                    key={entry.id}
                    className="p-2 bg-surface border border-border rounded-md flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums font-semibold text-copper-700">
                          {Number(entry.duration_hours || 0).toFixed(1)}h
                        </span>
                        <span className="font-mono tabular-nums text-[10px] text-text-muted">
                          {entry.work_date || (entry as any).date}
                        </span>
                      </div>
                      {entry.description && (
                        <p className="text-[11px] text-text-secondary truncate mt-0.5">
                          {entry.description}
                        </p>
                      )}
                    </div>
                    {(isAdmin || entry.user_id === currentUser?.id) && (
                      <button
                        type="button"
                        onClick={() => deleteTimeEntryMutation.mutate(entry.id)}
                        disabled={deleteTimeEntryMutation.isPending}
                        className="p-1 text-text-muted hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-red-500/10 transition-colors shrink-0"
                        title="Remove time entry"
                        aria-label="Remove time entry"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <hr className="border-border" />

          {/* File Attachments */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider tabular-nums">
                Attachments ({attachments.length})
              </span>
              <label className="inline-flex items-center gap-1 text-xs text-copper-700 hover:text-copper-800 cursor-pointer font-medium transition-colors">
                {isUploading ? (
                  <Spinner size="sm" />
                ) : (
                  <Upload className="w-3 h-3" />
                )}
                <span>{isUploading ? 'Uploading...' : 'Upload'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                />
              </label>
            </div>

            {isLoadingAttachments ? (
              <div className="py-2 flex justify-center">
                <Spinner size="sm" />
              </div>
            ) : attachments.length === 0 ? (
              <p className="text-text-muted text-[11px]">No attachments uploaded.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="p-2.5 bg-surface border border-border rounded-lg flex items-center justify-between gap-2 text-xs hover:border-border-strong transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary truncate max-w-[160px]">
                        {att.filename}
                      </p>
                      <p className="text-[10px] text-text-muted font-mono tabular-nums">
                        {formatFileSize(att.file_size)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => api.attachments.downloadAttachment(att.id, att.filename)}
                        className="p-1 text-text-muted hover:text-copper-700 rounded hover:bg-surface-hover transition-colors"
                        title="Download"
                        aria-label={`Download ${att.filename}`}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAttachmentMutation.mutate(att.id)}
                        className="p-1 text-text-muted hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-red-500/10 transition-colors"
                        title="Delete"
                        aria-label={`Delete ${att.filename}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delay Explanation Inquiry Modal */}
      {isDelayModalOpen && (
        <Modal
          isOpen={isDelayModalOpen}
          onClose={() => setIsDelayModalOpen(false)}
          title="Dispatch Task Delay Explanation Inquiry"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setIsDelayModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={delayInquiryMutation.isPending}
                onClick={() => delayInquiryMutation.mutate(delayMessage)}
              >
                Dispatch Inquiry Email
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4 text-xs">
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-700 dark:text-red-300 leading-relaxed">
              This will send an urgent inquiry email to{' '}
              <strong>
                {task.assignee?.full_name} ({task.assignee?.email})
              </strong>{' '}
              with Project Managers in CC, requesting an immediate status report on schedule delay
              and roadblocks.
            </div>

            <div>
              <label className="font-semibold text-text-secondary block mb-1.5">
                Custom Inquiry Note / Specific Roadblock Question (Optional)
              </label>
              <Textarea
                placeholder="e.g. Please clarify why the firmware bench testing was delayed past target freeze date..."
                value={delayMessage}
                onChange={(e) => setDelayMessage(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Task Confirmation Modal */}
      {isDeleteModalOpen && (
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Delete Task Confirmation"
          footer={
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleteTaskMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={deleteTaskMutation.isPending}
                onClick={() => deleteTaskMutation.mutate()}
              >
                Permanently Delete
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-2">
            <p className="text-xs text-text-secondary">
              Are you sure you want to permanently delete task{' '}
              <strong className="text-text-primary font-mono tabular-nums">
                ENG-{taskCode}
              </strong>{' '}
              — <strong className="text-text-primary">{task.title}</strong>?
            </p>
            <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">
              This action is restricted to administrators and will permanently remove this task from
              all sprint boards, project metrics, and timesheets.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default TaskDetail;
