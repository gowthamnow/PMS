import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { format } from 'date-fns';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { ProgressDonut } from '../components/charts/ProgressDonut';
import { WorkloadBar } from '../components/charts/WorkloadBar';
import { formatRelativeTime, formatDate } from '../lib/utils';
import toast from 'react-hot-toast';
import {
  FolderOpen,
  CheckSquare,
  AlertOctagon,
  Clock,
  ArrowRight,
  Activity,
  Calendar,
  Send,
  Sparkles,
  Cpu,
  Plus,
  Trash2,
  Sun,
  Sunset,
} from 'lucide-react';

interface DayPlanItem {
  id: string;
  text: string;
  completed: boolean;
  taskId?: string;
}

const DEFAULT_DAY_PLAN: DayPlanItem[] = [
  { id: '1', text: 'Review priority engineering tasks for today', completed: false },
  { id: '2', text: 'Inspect hardware schematics & check pinouts', completed: false },
];

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const todayFormatted = format(new Date(), 'EEEE, MMMM d, yyyy');
  const isAdmin = user?.role === 'ADMIN';

  // State for Day Plan (persisted in localStorage per user)
  const [dayPlan, setDayPlan] = useState<DayPlanItem[]>(() => {
    if (!user) return DEFAULT_DAY_PLAN;
    try {
      const saved = localStorage.getItem(`pms_day_plan_${user.id}`);
      if (saved) return JSON.parse(saved);
    } catch {
      return DEFAULT_DAY_PLAN;
    }
    return DEFAULT_DAY_PLAN;
  });
  const [newPlanText, setNewPlanText] = useState('');

  // Load user-specific day plan if user becomes available after mount
  useEffect(() => {
    if (!user) return;
    try {
      const saved = localStorage.getItem(`pms_day_plan_${user.id}`);
      if (saved) {
        setDayPlan(JSON.parse(saved));
      }
    } catch {
      // ignore storage errors
    }
  }, [user?.id]);

  useEffect(() => {
    if (user) {
      try {
        localStorage.setItem(`pms_day_plan_${user.id}`, JSON.stringify(dayPlan));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [dayPlan, user]);

  const toggleDayPlanItem = (id: string) => {
    setDayPlan((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const addDayPlanItem = (text: string, taskId?: string) => {
    if (!text.trim()) return;
    setDayPlan((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: text.trim(), completed: false, taskId },
    ]);
    setNewPlanText('');
    toast.success('Added to Day Plan');
  };

  const removeDayPlanItem = (id: string) => {
    setDayPlan((prev) => prev.filter((item) => item.id !== id));
  };

  // Queries
  const {
    data: stats,
    isLoading: isLoadingStats,
    error: statsError,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => api.dashboard.getStats(),
  });

  const { data: projectsData, isLoading: isLoadingProjects } = useQuery({
    queryKey: ['projects', { page: 1, page_size: 6 }],
    queryFn: () => api.projects.getProjects({ page: 1, page_size: 6 }),
  });

  const { data: userTasksData, isLoading: isLoadingUserTasks } = useQuery({
    queryKey: ['tasks', { assignee_id: user?.id, page: 1, page_size: 50 }],
    queryFn: () =>
      api.tasks.getTasks({
        assignee_id: user?.id,
        page: 1,
        page_size: 50,
      }),
    enabled: !!user,
  });

  const { data: timeEntriesData } = useQuery({
    queryKey: ['timeEntries', { user_id: user?.id }],
    queryFn: () => api.tasks.getTimeEntries({ user_id: user?.id }),
    enabled: !!user,
  });

  const { data: activities = [], isLoading: isLoadingActivity } = useQuery({
    queryKey: ['dashboard', 'activity'],
    queryFn: () => api.dashboard.getActivity(15),
  });

  // Action: Send team reminders
  const [isSendingReminder, setIsSendingReminder] = useState(false);
  const handleTriggerReminders = async (type: 'stale' | 'morning' | 'evening') => {
    setIsSendingReminder(true);
    try {
      if (type === 'morning') {
        const res = await api.tasks.triggerMorningReminder(true);
        toast.success(`Morning kickoff dispatched to ${res.reminders_sent || 0} engineer(s)`);
      } else if (type === 'evening') {
        const res = await api.tasks.triggerEveningReminder();
        toast.success(`Evening wrap-up dispatched to ${res.reminders_sent || 0} engineer(s)`);
      } else {
        const res = await api.tasks.checkStaleNotifications(undefined, true);
        toast.success(`Pending task reminders dispatched to ${res.reminders_sent || 0} assignee(s)`);
      }
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch {
      toast.error('Failed to trigger reminders');
    } finally {
      setIsSendingReminder(false);
    }
  };

  if (statsError) {
    return (
      <div className="py-8">
        <ErrorState
          title="Could not load engineering dashboard"
          message="Ensure your backend service is running and accessible."
          onRetry={refetchStats}
        />
      </div>
    );
  }

  // Engineer calculations
  const myTasks = userTasksData?.items || [];
  const priorityTasks = myTasks.filter(
    (t) => t.status !== 'DONE' && (t.priority === 'CRITICAL' || t.priority === 'HIGH')
  );
  const nextAssignedTasks = myTasks.filter((t) => t.status === 'TODO');
  const pendingByStatus = {
    in_progress: myTasks.filter((t) => t.status === 'IN_PROGRESS').length,
    in_review: myTasks.filter((t) => t.status === 'IN_REVIEW').length,
    blocked: myTasks.filter((t) => t.status === 'BLOCKED').length,
    todo: myTasks.filter((t) => t.status === 'TODO').length,
    done: myTasks.filter((t) => t.status === 'DONE').length,
  };

  const todayDateStr = format(new Date(), 'yyyy-MM-dd');
  const safeTimeEntries: any[] = Array.isArray(timeEntriesData)
    ? timeEntriesData
    : (timeEntriesData as any)?.items || [];
  const hoursLoggedToday = safeTimeEntries
    .filter((e) => (e.work_date || e.date) === todayDateStr)
    .reduce((sum, e) => sum + Number(e.duration_hours || 0), 0);
  const hoursThisWeek = safeTimeEntries.reduce(
    (sum, e) => sum + Number(e.duration_hours || 0),
    0
  );

  const myProjects = projectsData?.items || [];
  const priorityProject = myProjects[0];
  const priorityProjectPct = priorityProject?.task_count
    ? Math.round(((priorityProject.completed_task_count || 0) / priorityProject.task_count) * 100)
    : 0;

  const openTaskCount =
    (stats?.tasks_by_status?.TODO || 0) +
    (stats?.tasks_by_status?.IN_PROGRESS || 0) +
    (stats?.tasks_by_status?.IN_REVIEW || 0) +
    (stats?.tasks_by_status?.BLOCKED || 0);

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-semibold text-text-primary tracking-tight">
              {isAdmin
                ? 'Engineering Operations Hub'
                : `Welcome back, ${user?.full_name || 'Engineer'}`}
            </h1>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide uppercase bg-copper-50 text-copper-800 border border-copper-600/20">
              {isAdmin ? 'Administrator' : 'Workspace'}
            </span>
          </div>
          <p className="text-xs text-text-muted mt-1 flex items-center gap-1.5 tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-copper-600" />
            <span>{todayFormatted}</span>
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {isAdmin ? (
            <>
              <button
                type="button"
                disabled={isSendingReminder}
                onClick={() => handleTriggerReminders('morning')}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-primary disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 shadow-subtle"
                title="Send Morning Login Reminder"
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Morning Kickoff</span>
              </button>
              <button
                type="button"
                disabled={isSendingReminder}
                onClick={() => handleTriggerReminders('evening')}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-primary disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 shadow-subtle"
                title="Send Evening Git Push & Update Reminder"
              >
                <Sunset className="w-3.5 h-3.5 text-orange-500" />
                <span>Evening Wrap-up</span>
              </button>
              <button
                type="button"
                disabled={isSendingReminder}
                onClick={() => handleTriggerReminders('stale')}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-copper-600/30 bg-copper-50 hover:bg-copper-100 text-copper-800 disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 shadow-subtle"
              >
                <Send className="w-3.5 h-3.5 text-copper-700" />
                <span>Stale Reminders</span>
              </button>
            </>
          ) : (
            <Link
              to="/timesheet"
              className="text-xs font-medium px-3.5 py-1.5 rounded-lg bg-copper-600 hover:bg-copper-700 text-white transition-colors inline-flex items-center gap-1.5 shadow-subtle"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Log Bench Hours</span>
            </Link>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1. INDIVIDUAL ENGINEER VIEW                              */}
      {/* ======================================================== */}
      {!isAdmin ? (
        <div className="flex flex-col gap-5">
          {/* Top Row: Focus Project & Work Hours */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Spotlight Card: Priority Project */}
            <div className="lg:col-span-2 rounded-xl border border-border bg-surface p-5 shadow-subtle relative overflow-hidden flex flex-col justify-between">
              <div className="absolute -top-4 -right-4 opacity-[0.04] pointer-events-none">
                <Cpu className="w-40 h-40 text-copper-600" />
              </div>

              <div className="relative">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-copper-50 text-copper-800 border border-copper-600/20">
                    <Sparkles className="w-3 h-3 text-copper-600" />
                    Priority Focus Project
                  </span>
                  {priorityProject && (
                    <Badge variant="project" value={priorityProject.status} size="sm" />
                  )}
                </div>

                {isLoadingProjects ? (
                  <div className="py-10 flex justify-center">
                    <Spinner size="sm" />
                  </div>
                ) : priorityProject ? (
                  <div>
                    <h2 className="text-lg font-semibold text-text-primary tracking-tight">
                      {priorityProject.name}
                    </h2>
                    <p className="text-xs text-text-secondary mt-1 line-clamp-2 max-w-xl leading-relaxed">
                      {priorityProject.description ||
                        priorityProject.objectives ||
                        'Active engineering project.'}
                    </p>

                    <div className="mt-4 p-3.5 rounded-lg bg-surface-subtle border border-border">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-medium text-text-secondary">Project Completion</span>
                        <span className="font-mono tabular-nums font-semibold text-text-primary">
                          {priorityProjectPct}%
                        </span>
                      </div>
                      <ProgressBar value={priorityProjectPct} size="sm" showPercentage={false} />
                      <div className="flex items-center justify-between text-[11px] text-text-muted mt-2 font-mono tabular-nums">
                        <span>{priorityProject.completed_task_count || 0} completed</span>
                        <span>{priorityProject.task_count || 0} total tasks</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center text-text-muted text-xs">
                    No active projects assigned yet.
                  </div>
                )}
              </div>

              <div className="relative mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                <span className="text-text-muted tabular-nums">
                  {priorityProject?.target_date
                    ? `Deadline: ${formatDate(priorityProject.target_date, 'MMM d, yyyy')}`
                    : 'Sprint active'}
                </span>
                {priorityProject && (
                  <Link
                    to={`/projects/${priorityProject.id}`}
                    className="font-medium text-copper-700 hover:text-copper-800 inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Open Project</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>

            {/* Right Column: Work Hours & Task Breakdown */}
            <div className="flex flex-col gap-4">
              {/* Today's Hours */}
              <div className="rounded-xl border border-border bg-surface p-5 shadow-subtle flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                    Today&apos;s Hours
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-copper-50 flex items-center justify-center text-copper-600">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>

                <div className="my-3">
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-semibold font-mono tabular-nums text-text-primary leading-none">
                      {hoursLoggedToday.toFixed(1)}
                    </span>
                    <span className="text-xs text-text-muted font-mono tabular-nums">
                      / 8.0h target
                    </span>
                  </div>
                  <ProgressBar
                    value={Math.min(100, Math.round((hoursLoggedToday / 8.0) * 100))}
                    size="sm"
                    showPercentage={false}
                  />
                </div>

                <div className="text-[11px] text-text-muted flex items-center justify-between font-mono tabular-nums pt-2.5 border-t border-border">
                  <span>
                    This week:{' '}
                    <strong className="text-text-primary">{hoursThisWeek.toFixed(1)}h</strong>
                  </span>
                  <Link
                    to="/timesheet"
                    className="font-sans font-medium text-copper-700 hover:text-copper-800 inline-flex items-center gap-1"
                  >
                    Log <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Status Breakdown */}
              <div className="rounded-xl border border-border bg-surface p-5 shadow-subtle">
                <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block mb-3">
                  Task Status Breakdown
                </span>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <span className="text-[10px] text-blue-700 dark:text-blue-400 font-medium block">
                      Active
                    </span>
                    <span className="text-lg font-semibold font-mono tabular-nums text-text-primary">
                      {pendingByStatus.in_progress}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                    <span className="text-[10px] text-red-700 dark:text-red-400 font-medium block">
                      Blocked
                    </span>
                    <span className="text-lg font-semibold font-mono tabular-nums text-text-primary">
                      {pendingByStatus.blocked}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-violet-500/10 border border-violet-500/20">
                    <span className="text-[10px] text-violet-700 dark:text-violet-400 font-medium block">
                      Review
                    </span>
                    <span className="text-lg font-semibold font-mono tabular-nums text-text-primary">
                      {pendingByStatus.in_review}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium block">
                      Done
                    </span>
                    <span className="text-lg font-semibold font-mono tabular-nums text-text-primary">
                      {pendingByStatus.done}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Middle Row: Day Plan & High Priority Tasks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Day Plan Checklist */}
            <div className="rounded-xl border border-border bg-surface p-5 shadow-subtle flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-copper-600" />
                    <h3 className="font-semibold text-text-primary text-sm">Today&apos;s Day Plan</h3>
                  </div>
                  <span className="text-[11px] text-text-muted font-mono tabular-nums">
                    {dayPlan.filter((i) => i.completed).length}/{dayPlan.length} done
                  </span>
                </div>

                <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
                  {dayPlan.length === 0 ? (
                    <p className="text-xs text-text-muted py-6 text-center border border-dashed border-border rounded-lg">
                      Your day plan is empty. Add your daily goals below.
                    </p>
                  ) : (
                    dayPlan.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                          item.completed
                            ? 'bg-surface-subtle border-border text-text-muted line-through'
                            : 'bg-surface border-border hover:border-border-strong text-text-primary'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 flex-1 cursor-pointer min-w-0">
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={() => toggleDayPlanItem(item.id)}
                            className="rounded border-border-strong bg-surface text-copper-600 focus:ring-copper-500 w-3.5 h-3.5 shrink-0"
                          />
                          <span className="font-medium select-none truncate">{item.text}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => removeDayPlanItem(item.id)}
                          className="text-text-muted hover:text-red-600 dark:hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors shrink-0"
                          title="Remove item"
                          aria-label={`Remove ${item.text}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addDayPlanItem(newPlanText);
                }}
                className="mt-4 pt-3 border-t border-border flex items-center gap-2"
              >
                <input
                  type="text"
                  placeholder="Add goal to today's plan..."
                  value={newPlanText}
                  onChange={(e) => setNewPlanText(e.target.value)}
                  className="flex-1 text-xs bg-surface-subtle border border-border rounded-lg px-3 py-2 text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-copper-600/20 focus:border-copper-600 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!newPlanText.trim()}
                  className="px-3 py-2 bg-copper-600 hover:bg-copper-700 disabled:opacity-50 text-white rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>

            {/* High Priority Tasks */}
            <div className="rounded-xl border border-border bg-surface p-5 shadow-subtle flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <AlertOctagon className="w-4 h-4 text-red-500" />
                    <h3 className="font-semibold text-text-primary text-sm">High Priority Tasks</h3>
                  </div>
                  <Link
                    to="/my-tasks"
                    className="text-xs font-medium text-copper-700 hover:text-copper-800 inline-flex items-center gap-1 tabular-nums"
                  >
                    <span>View all ({myTasks.length})</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto pr-1">
                  {isLoadingUserTasks ? (
                    <div className="py-10 flex justify-center">
                      <Spinner size="sm" />
                    </div>
                  ) : priorityTasks.length === 0 ? (
                    <p className="text-xs text-text-muted py-8 text-center border border-dashed border-border rounded-lg">
                      No urgent or critical tasks pending right now.
                    </p>
                  ) : (
                    priorityTasks.slice(0, 5).map((task) => (
                      <div
                        key={task.id}
                        className="p-3 rounded-lg border border-border hover:border-border-strong bg-surface hover:bg-surface-hover/50 transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono tabular-nums text-[10px] text-text-muted font-semibold">
                              ENG-{task.task_number ? task.task_number.toString().padStart(3, '0') : task.id.slice(0, 4)}
                            </span>
                            <Badge variant="priority" value={task.priority} size="sm" />
                            <Badge variant="status" value={task.status} size="sm" />
                          </div>
                          <Link
                            to={`/tasks/${task.id}`}
                            className="font-medium text-xs text-text-primary hover:text-copper-700 truncate block mt-1.5 transition-colors"
                          >
                            {task.title}
                          </Link>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            addDayPlanItem(`ENG-${task.task_number}: ${task.title}`, task.id)
                          }
                          className="p-1.5 rounded-md border border-border bg-surface-subtle hover:bg-copper-50 hover:text-copper-800 hover:border-copper-600/30 text-text-secondary text-[11px] font-medium inline-flex items-center gap-1 transition-colors shrink-0"
                          title="Add to Day Plan"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Focus</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-muted">
                <span className="tabular-nums">
                  Backlog:{' '}
                  <strong className="text-text-primary">{nextAssignedTasks.length} tasks</strong> in
                  To Do
                </span>
                <Link
                  to="/my-tasks"
                  className="text-copper-700 hover:text-copper-800 font-medium inline-flex items-center gap-1"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ======================================================== */
        /* 2. SYSTEM ADMINISTRATOR EXECUTIVE VIEW                   */
        /* ======================================================== */
        <div className="flex flex-col gap-5">
          {/* Top 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                  Active Projects
                </span>
                <div className="text-2xl font-semibold font-mono tabular-nums text-text-primary mt-1">
                  {isLoadingStats ? <Spinner size="sm" /> : stats?.active_projects || 0}
                </div>
              </div>
              <div className="w-9 h-9 rounded-lg bg-copper-50 flex items-center justify-center text-copper-600 shrink-0">
                <FolderOpen className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                  Open Tasks
                </span>
                <div className="text-2xl font-semibold font-mono tabular-nums text-text-primary mt-1">
                  {isLoadingStats ? <Spinner size="sm" /> : openTaskCount}
                </div>
              </div>
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                <CheckSquare className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                  Overdue Tasks
                </span>
                <div
                  className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                    (stats?.overdue_tasks || 0) > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-text-primary'
                  }`}
                >
                  {isLoadingStats ? <Spinner size="sm" /> : stats?.overdue_tasks || 0}
                </div>
              </div>
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  (stats?.overdue_tasks || 0) > 0
                    ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                    : 'bg-surface-subtle text-text-muted'
                }`}
              >
                <AlertOctagon className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-surface p-4 rounded-xl border border-border shadow-subtle flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                  Logged This Week
                </span>
                <div className="text-2xl font-semibold font-mono tabular-nums text-text-primary mt-1">
                  {isLoadingStats ? <Spinner size="sm" /> : `${stats?.hours_logged_this_week || 0}h`}
                </div>
              </div>
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <Clock className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Admin Mid Section: Task Status Donut, Active Projects, Workload */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Task Status Distribution Donut */}
            <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                <h3 className="font-semibold text-text-primary text-sm">Task Distribution</h3>
                <Link
                  to="/my-tasks"
                  className="text-xs font-medium text-copper-700 hover:text-copper-800 inline-flex items-center gap-1"
                >
                  <span>All Tasks</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="flex-1 flex items-center justify-center">
                {stats?.tasks_by_status ? (
                  <ProgressDonut tasksByStatus={stats.tasks_by_status} />
                ) : isLoadingStats ? (
                  <Spinner size="sm" />
                ) : (
                  <p className="text-xs text-text-muted py-12">No task data available.</p>
                )}
              </div>
            </div>

            {/* Active Projects List */}
            <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                <h3 className="font-semibold text-text-primary text-sm">Active Projects</h3>
                <Link
                  to="/projects"
                  className="text-xs font-medium text-copper-700 hover:text-copper-800 inline-flex items-center gap-1 tabular-nums"
                >
                  <span>View all ({projectsData?.total || 0})</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {isLoadingProjects ? (
                <div className="py-10 flex justify-center">
                  <Spinner size="sm" />
                </div>
              ) : (projectsData?.items || []).length === 0 ? (
                <p className="text-xs text-text-muted py-10 text-center">No active projects.</p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {(projectsData?.items || []).slice(0, 5).map((project) => {
                    const pct = project.task_count
                      ? Math.round(((project.completed_task_count || 0) / project.task_count) * 100)
                      : 0;
                    return (
                      <div
                        key={project.id}
                        className="p-3 rounded-lg border border-border bg-surface-subtle/60 hover:border-border-strong transition-colors flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            to={`/projects/${project.id}`}
                            className="font-medium text-xs text-text-primary hover:text-copper-700 truncate transition-colors"
                          >
                            {project.name}
                          </Link>
                          <Badge variant="project" value={project.status} size="sm" />
                        </div>
                        <ProgressBar value={pct} size="sm" />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Team Workload Bar Chart */}
            <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                <h3 className="font-semibold text-text-primary text-sm">Team Workload</h3>
                <Link
                  to="/team"
                  className="text-xs font-medium text-copper-700 hover:text-copper-800 inline-flex items-center gap-1"
                >
                  <span>Directory</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {stats?.workload_by_user && stats.workload_by_user.length > 0 ? (
                <WorkloadBar data={stats.workload_by_user} />
              ) : isLoadingStats ? (
                <div className="py-12 flex justify-center">
                  <Spinner size="sm" />
                </div>
              ) : (
                <p className="text-xs text-text-muted py-12 text-center">
                  No workload data available.
                </p>
              )}
            </div>
          </div>

          {/* Activity Stream */}
          <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle">
            <h3 className="font-semibold text-text-primary text-sm pb-3 mb-2 border-b border-border flex items-center gap-2">
              <Activity className="w-4 h-4 text-copper-600" />
              <span>Recent Engineering Activity</span>
            </h3>
            {isLoadingActivity ? (
              <div className="py-8 flex justify-center">
                <Spinner size="sm" />
              </div>
            ) : activities.length === 0 ? (
              <p className="text-xs text-text-muted py-8 text-center">No recent activity.</p>
            ) : (
              <div className="flex flex-col divide-y divide-border text-xs">
                {activities.slice(0, 8).map((act: any) => (
                  <div
                    key={act.id}
                    className="py-2.5 flex items-center justify-between gap-4 hover:bg-surface-hover/40 px-2 -mx-2 rounded-md transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-copper-600 shrink-0" />
                      <span className="text-text-primary truncate">{act.message}</span>
                    </div>
                    <span className="text-[11px] text-text-muted font-mono tabular-nums whitespace-nowrap shrink-0">
                      {formatRelativeTime(act.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
