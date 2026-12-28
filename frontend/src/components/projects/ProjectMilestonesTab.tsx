import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Milestone, MilestoneStatus } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Select } from '../ui/Select';
import { DatePicker } from '../ui/DatePicker';
import { Modal } from '../ui/Modal';
import { ProgressBar } from '../ui/ProgressBar';
import { Spinner } from '../ui/Spinner';
import { EmptyState } from '../ui/EmptyState';
import { formatDate } from '../../lib/utils';
import {
  Flag,
  Plus,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Edit2,
  Trash2,
  CircleDot,
} from 'lucide-react';
import toast from 'react-hot-toast';

export interface ProjectMilestonesTabProps {
  projectId: string;
  canManage: boolean;
}

const STATUS_META: Record<
  MilestoneStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    icon: React.ReactNode;
  }
> = {
  PENDING: {
    label: 'Pending',
    badgeClass:
      'bg-surface-subtle text-text-secondary border-border',
    dotClass: 'bg-slate-400',
    icon: <Clock className="w-3.5 h-3.5 text-text-muted" />,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeClass:
      'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50',
    dotClass: 'bg-blue-500',
    icon: <CircleDot className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />,
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50',
    dotClass: 'bg-emerald-500',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />,
  },
  MISSED: {
    label: 'Missed',
    badgeClass:
      'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/50',
    dotClass: 'bg-red-500',
    icon: <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />,
  },
};

const isPastDue = (m: Milestone): boolean => {
  if (!m.due_date || m.status === 'COMPLETED') return false;
  const due = new Date(m.due_date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
};

export const ProjectMilestonesTab: React.FC<ProjectMilestonesTabProps> = ({
  projectId,
  canManage,
}) => {
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [milestoneToDelete, setMilestoneToDelete] = useState<Milestone | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<MilestoneStatus>('PENDING');

  const { data: milestones = [], isLoading } = useQuery({
    queryKey: ['milestones', projectId],
    queryFn: () => api.milestones.list(projectId),
    enabled: !!projectId,
  });

  const openCreateModal = () => {
    setEditingMilestone(null);
    setTitle('');
    setDescription('');
    setDueDate('');
    setStatus('PENDING');
    setIsModalOpen(true);
  };

  const openEditModal = (m: Milestone) => {
    setEditingMilestone(m);
    setTitle(m.title);
    setDescription(m.description || '');
    setDueDate(m.due_date ? m.due_date.slice(0, 10) : '');
    setStatus(m.status);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingMilestone(null);
  };

  const createMutation = useMutation({
    mutationFn: () =>
      api.milestones.create({
        project_id: projectId,
        title: title.trim(),
        description: description.trim() || undefined,
        due_date: dueDate || null,
        status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones', projectId] });
      closeModal();
      toast.success('Milestone created');
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || 'Failed to create milestone'),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      api.milestones.update(editingMilestone!.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        due_date: dueDate || null,
        status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones', projectId] });
      closeModal();
      toast.success('Milestone updated');
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || 'Failed to update milestone'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.milestones.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones', projectId] });
      setMilestoneToDelete(null);
      toast.success('Milestone deleted');
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || 'Failed to delete milestone'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Milestone title is required');
      return;
    }
    if (editingMilestone) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  };

  const totalCount = milestones.length;
  const completedCount = milestones.filter((m) => m.status === 'COMPLETED').length;
  const inProgressCount = milestones.filter((m) => m.status === 'IN_PROGRESS').length;
  const overdueCount = milestones.filter((m) => m.status === 'MISSED' || isPastDue(m)).length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Total Milestones
            </p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-text-primary mt-1">
              {totalCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-copper-50 border border-copper-200/60 dark:border-copper-700/30 flex items-center justify-center text-copper-700">
            <Flag className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Completed
            </p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {completedCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              In Progress
            </p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
              {inProgressCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-800/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <CircleDot className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Overdue / Missed
            </p>
            <p
              className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                overdueCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-text-primary'
              }`}
            >
              {overdueCount}
            </p>
          </div>
          <div
            className={`w-10 h-10 rounded-lg border flex items-center justify-center ${
              overdueCount > 0
                ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400'
                : 'bg-surface-subtle border-border text-text-muted'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Main Timeline Container */}
      <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <h3 className="text-sm font-bold text-text-primary">
                Project Timeline &amp; Milestones
              </h3>
              <span className="font-mono text-[11px] font-semibold tabular-nums text-copper-700 bg-copper-50 px-2 py-0.5 rounded-full border border-copper-200/60 dark:border-copper-700/30">
                {completionPct}% complete
              </span>
            </div>
            <div className="mt-2 max-w-sm">
              <ProgressBar value={completionPct} size="sm" showPercentage={false} />
            </div>
          </div>

          {canManage && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={openCreateModal}
            >
              Add Milestone
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="py-12 flex justify-center">
            <Spinner size="md" />
          </div>
        ) : milestones.length === 0 ? (
          <EmptyState
            heading="No milestones scheduled"
            description="Track schematic freezes, PCB rev sign-offs, firmware bring-up, and release checkpoints."
            icon={<Flag className="w-9 h-9 text-text-muted" />}
            action={
              canManage
                ? { label: 'Create First Milestone', onClick: openCreateModal }
                : undefined
            }
          />
        ) : (
          <div className="relative pl-6 flex flex-col gap-4 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-border">
            {milestones.map((m) => {
              const meta = STATUS_META[m.status] || STATUS_META.PENDING;
              const overdue = isPastDue(m);

              return (
                <div key={m.id} className="relative group">
                  {/* Timeline node dot */}
                  <span
                    className={`absolute -left-6 top-5 w-[11px] h-[11px] rounded-full ring-4 ring-surface ${meta.dotClass}`}
                  />

                  <div className="p-4 rounded-xl border border-border bg-surface-subtle/50 hover:bg-surface-hover hover:border-border-strong transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-xs font-bold text-text-primary truncate">
                          {m.title}
                        </h4>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.badgeClass}`}
                        >
                          {meta.icon}
                          {meta.label}
                        </span>
                        {overdue && m.status !== 'MISSED' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/50">
                            Overdue
                          </span>
                        )}
                      </div>
                      {m.description && (
                        <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                          {m.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0 justify-between sm:justify-end">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border border-border text-[11px] text-text-secondary font-mono tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-text-muted" />
                        <span>
                          {m.due_date ? formatDate(m.due_date, 'MMM d, yyyy') : 'No due date'}
                        </span>
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            className="p-1.5 rounded-md text-text-muted hover:text-copper-700 hover:bg-surface transition-colors"
                            title="Edit milestone"
                            aria-label={`Edit milestone ${m.title}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setMilestoneToDelete(m)}
                            className="p-1.5 rounded-md text-text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                            title="Delete milestone"
                            aria-label={`Delete milestone ${m.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingMilestone ? 'Edit Milestone' : 'Create Project Milestone'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={closeModal} type="button">
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={createMutation.isPending || updateMutation.isPending}
              onClick={handleSubmit}
              type="button"
            >
              {editingMilestone ? 'Save Changes' : 'Create Milestone'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Milestone Title"
            placeholder="e.g. Schematic Design Freeze (Rev A)"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DatePicker
              label="Target Due Date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as MilestoneStatus)}
            >
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="MISSED">Missed</option>
            </Select>
          </div>

          <Textarea
            label="Description / Exit Criteria"
            placeholder="Key deliverables required to mark this milestone complete..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!milestoneToDelete}
        onClose={() => setMilestoneToDelete(null)}
        title="Delete Milestone"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-lg text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900 dark:text-red-200">
                Permanently delete &ldquo;{milestoneToDelete?.title}&rdquo;?
              </p>
              <p className="mt-1 leading-relaxed">
                This milestone will be removed from the project timeline. This cannot be undone.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMilestoneToDelete(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={deleteMutation.isPending}
              onClick={() => milestoneToDelete && deleteMutation.mutate(milestoneToDelete.id)}
            >
              Delete Milestone
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
