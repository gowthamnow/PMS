import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { WorkloadItem } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { StatusBadge } from '../components/tasks/StatusBadge';
import { PriorityBadge } from '../components/tasks/PriorityBadge';
import { formatDate } from '../lib/utils';
import {
  Users,
  Download,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Clock,
  Building2,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const TeamPage: React.FC = () => {
  const { user } = useAuth();
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

  // Fetch Team Workload
  const {
    data: workload = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['reports', 'team-workload', { workspace_id: user?.workspace_id }],
    queryFn: () => api.reports.getTeamWorkload(),
  });

  // Fetch Projects for task drilldown & CSV export filter
  const { data: projectsData } = useQuery({
    queryKey: ['projects', { page: 1, page_size: 50, workspace_id: user?.workspace_id }],
    queryFn: () => api.projects.getProjects({ page: 1, page_size: 50 }),
  });

  // Fetch expanded user's tasks (scoped to selectedProjectId if chosen)
  const { data: userTasksData, isLoading: isLoadingUserTasks } = useQuery({
    queryKey: ['tasks', { assignee_id: expandedUserId, project_id: selectedProjectId || undefined }],
    queryFn: () =>
      api.tasks.getTasks({
        assignee_id: expandedUserId || undefined,
        project_id: selectedProjectId || undefined,
        page: 1,
        page_size: 20,
      }),
    enabled: !!expandedUserId,
  });

  const handleExportCSV = async () => {
    try {
      await api.reports.exportCSV('workload', { project_id: selectedProjectId || undefined });
      toast.success('Team workload CSV exported');
    } catch {
      toast.error('Failed to export CSV');
    }
  };

  const toggleExpand = (userId: string) => {
    setExpandedUserId(expandedUserId === userId ? null : userId);
  };

  const safeWorkload: WorkloadItem[] = Array.isArray(workload)
    ? workload
    : workload && Array.isArray((workload as any).items)
    ? (workload as any).items
    : [];

  const totalEngineers = safeWorkload.length;
  const totalOpenTasks = safeWorkload.reduce(
    (sum, w) =>
      sum +
      (Number(w.todo || 0) +
        Number(w.in_progress || 0) +
        Number(w.in_review || 0) +
        Number(w.blocked || 0)),
    0
  );
  const totalBlockedOrOverdue = safeWorkload.reduce((sum, w) => sum + Number(w.blocked || 0), 0);

  if (error) {
    return (
      <ErrorState
        title="Could not load team workload"
        message="Please check server connection."
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-text-primary tracking-tight">
              Team Progress &amp; Capacity
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-copper-50 text-copper-800 border border-copper-200/70 dark:border-copper-700/40">
              <Building2 className="w-3 h-3" />
              {user?.workspace_name || 'All Workspaces'}
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1">
            Monitor engineering capacity, assigned workload, and logged hours across active initiatives.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Download className="w-3.5 h-3.5" />}
          onClick={handleExportCSV}
        >
          Export CSV
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Total Engineers
            </span>
            <div className="text-2xl font-bold font-mono tabular-nums text-text-primary mt-1">
              {isLoading ? <Spinner size="sm" /> : totalEngineers}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-copper-50 border border-copper-200/50 dark:border-copper-700/30 flex items-center justify-center">
            <Users className="w-4 h-4 text-copper-700" />
          </div>
        </div>

        <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Active / Open Tasks
            </span>
            <div className="text-2xl font-bold font-mono tabular-nums text-text-primary mt-1">
              {isLoading ? <Spinner size="sm" /> : totalOpenTasks}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-800/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Blocked Tasks
            </span>
            <div
              className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                totalBlockedOrOverdue > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-text-primary'
              }`}
            >
              {isLoading ? <Spinner size="sm" /> : totalBlockedOrOverdue}
            </div>
          </div>
          <div
            className={`w-10 h-10 rounded-lg border flex items-center justify-center ${
              totalBlockedOrOverdue > 0
                ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400'
                : 'bg-surface-subtle border-border text-text-muted'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface p-3 border border-border rounded-lg shadow-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <label htmlFor="team-project-filter" className="text-xs font-medium text-text-secondary">
            Drilldown &amp; CSV Project Filter:
          </label>
          <select
            id="team-project-filter"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="h-8 text-xs bg-surface-subtle border border-border rounded-md px-2.5 text-text-primary focus:outline-none focus:ring-2 focus:ring-copper-500/20 focus:border-copper-600 cursor-pointer"
          >
            <option value="">All Projects</option>
            {projectsData?.items?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <span className="text-[11px] text-text-muted">
          Click any row to inspect assigned engineering tasks
        </span>
      </div>

      {/* Team Table with Expandable Rows */}
      <div className="bg-surface border border-border rounded-xl shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-subtle font-semibold text-text-secondary uppercase tracking-wider text-[11px]">
                <th className="w-10 px-4 py-3 text-center" />
                <th className="px-4 py-3">Engineer</th>
                <th className="w-24 px-4 py-3 text-center">To Do</th>
                <th className="w-28 px-4 py-3 text-center">In Progress</th>
                <th className="w-24 px-4 py-3 text-center">In Review</th>
                <th className="w-24 px-4 py-3 text-center">Blocked</th>
                <th className="w-24 px-4 py-3 text-center">Done</th>
                <th className="w-32 px-4 py-3 text-right">Hours / Week</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <Spinner size="md" />
                  </td>
                </tr>
              ) : safeWorkload.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-muted italic">
                    No engineers found.
                  </td>
                </tr>
              ) : (
                safeWorkload.map((item, idx) => {
                  const userId = item.user?.id || item.user_id || `user-${idx}`;
                  const fullName =
                    item.user?.full_name || item.full_name || item.username || 'Engineer';
                  const email =
                    item.user?.email ||
                    item.email ||
                    (item.username ? `${item.username}@engineering.local` : '');
                  const isExpanded = expandedUserId === userId;
                  return (
                    <React.Fragment key={userId}>
                      <tr
                        onClick={() => toggleExpand(userId)}
                        className={`hover:bg-surface-hover transition-colors cursor-pointer ${
                          isExpanded ? 'bg-surface-subtle/70' : ''
                        }`}
                      >
                        <td className="px-4 py-3 text-center text-text-muted">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-copper-600 mx-auto" />
                          ) : (
                            <ChevronRight className="w-4 h-4 mx-auto" />
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={fullName} size="sm" />
                            <div className="min-w-0">
                              <p className="font-semibold text-text-primary truncate">{fullName}</p>
                              <p className="text-[11px] text-text-muted truncate">{email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center font-mono tabular-nums font-medium text-text-secondary">
                          {item.todo}
                        </td>
                        <td className="px-4 py-3 text-center font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                          {item.in_progress}
                        </td>
                        <td className="px-4 py-3 text-center font-mono tabular-nums font-medium text-violet-600 dark:text-violet-400">
                          {item.in_review}
                        </td>
                        <td
                          className={`px-4 py-3 text-center font-mono tabular-nums font-bold ${
                            item.blocked > 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-text-muted'
                          }`}
                        >
                          {item.blocked}
                        </td>
                        <td className="px-4 py-3 text-center font-mono tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                          {item.done}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-col items-end gap-1 min-w-[76px]">
                            <span className="font-mono tabular-nums font-bold text-copper-700">
                              {item.hours_this_week}h
                            </span>
                            <div className="w-16 h-1.5 rounded-full bg-surface-subtle overflow-hidden border border-border/50">
                              <div
                                className="h-full rounded-full bg-copper-600 transition-all"
                                style={{
                                  width: `${Math.min(100, Math.round((Number(item.hours_this_week || 0) / 40) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Task Sub-row */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={8} className="p-4 bg-surface-subtle/60 border-b border-border">
                            <div className="bg-surface border border-border rounded-lg p-3.5 shadow-subtle">
                              <div className="flex items-center justify-between mb-2.5">
                                <h5 className="text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                                  Tasks Assigned to {fullName}
                                  {selectedProjectId ? ' (Filtered Project)' : ''}
                                </h5>
                                {userTasksData?.items && userTasksData.items.length > 0 && (
                                  <span className="text-[11px] font-mono tabular-nums text-text-muted">
                                    {userTasksData.items.length} shown
                                  </span>
                                )}
                              </div>
                              {isLoadingUserTasks ? (
                                <div className="py-4 text-center">
                                  <Spinner size="sm" />
                                </div>
                              ) : !userTasksData?.items || userTasksData.items.length === 0 ? (
                                <p className="text-xs text-text-muted italic py-2">
                                  No active tasks currently assigned
                                  {selectedProjectId ? ' for this project' : ''}.
                                </p>
                              ) : (
                                <div className="divide-y divide-border text-xs">
                                  {userTasksData.items.map((t) => (
                                    <div
                                      key={t.id}
                                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                    >
                                      <Link
                                        to={`/tasks/${t.id}`}
                                        onClick={(e) => e.stopPropagation()}
                                        className="flex items-center gap-2 min-w-0 group"
                                      >
                                        <span className="font-mono tabular-nums text-[11px] font-semibold text-text-muted shrink-0">
                                          #ENG-
                                          {t.task_number
                                            ? t.task_number.toString().padStart(3, '0')
                                            : t.id
                                            ? t.id.slice(0, 6)
                                            : '000'}
                                        </span>
                                        <span className="font-medium text-text-primary group-hover:text-copper-700 transition-colors truncate">
                                          {t.title}
                                        </span>
                                        <ExternalLink className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                      </Link>
                                      <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                                        <StatusBadge status={t.status} size="sm" />
                                        <PriorityBadge priority={t.priority} size="sm" />
                                        <span className="text-text-muted text-[11px] tabular-nums whitespace-nowrap">
                                          Due: {t.due_date ? formatDate(t.due_date, 'MMM d') : '—'}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
