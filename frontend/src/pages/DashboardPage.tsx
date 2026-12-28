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
  ArrowUpRight,
  Activity,
  Calendar,
  Send,
  Sparkles,
  Cpu,
  Plus,
  Trash2,
  Sun,
  Sunset,
  TrendingUp,
  Search,
  Settings,
  Users,
  BarChart3,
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
  const [now, setNow] = useState(() => new Date());
  const isAdmin = user?.role === 'ADMIN';

  // Live clock updating every minute
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const todayFormatted = format(now, 'EEE, MMM d, yyyy');
  const timeFormatted = format(now, 'h:mm a');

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
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: text.trim(),
        completed: false,
        taskId,
      },
    ]);
    setNewPlanText('');
    toast.success('Added to Day Plan');
  };

  const removeDayPlanItem = (id: string) => {
    setDayPlan((prev) => prev.filter((item) => item.id !== id));
  };

  const triggerQuickSearch = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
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

  const todayDateStr = format(now, 'yyyy-MM-dd');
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

  const doneCount = stats?.tasks_by_status?.DONE || 0;
  const openTaskCount =
    (stats?.tasks_by_status?.TODO || 0) +
    (stats?.tasks_by_status?.IN_PROGRESS || 0) +
    (stats?.tasks_by_status?.IN_REVIEW || 0) +
    (stats?.tasks_by_status?.BLOCKED || 0);
  const totalTaskCount = openTaskCount + doneCount;
  const completionPct = totalTaskCount > 0 ? Math.round((doneCount / totalTaskCount) * 100) : 0;
  const overdueCount = stats?.overdue_tasks || 0;

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.full_name?.split(' ')[0] || 'Engineer';

  const launchpadItems = [
    {
      label: 'Projects',
      subtitle: 'Hardware & PCB decks',
      to: '/projects',
      icon: FolderOpen,
      iconBg: 'bg-copper-50 border-copper-600/20 text-copper-600',
    },
    {
      label: 'Tasks',
      subtitle: 'Deliverables & sprint queue',
      to: '/tasks',
      icon: CheckSquare,
      iconBg: 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Team',
      subtitle: 'Directory & capacity',
      to: '/team',
      icon: Users,
      iconBg: 'bg-violet-500/10 border-violet-500/20 text-violet-600 dark:text-violet-400',
    },
    {
      label: 'Timesheet',
      subtitle: 'Daily bench hours',
      to: '/timesheet',
      icon: Clock,
      iconBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Reports',
      subtitle: 'Velocity & analytics',
      to: '/reports',
      icon: BarChart3,
      iconBg: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
    },
  ];

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* ======================================================== */}
      {/* COMMAND HERO BANNER                                      */}
      {/* ======================================================== */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card">
        {/* Ambient radial glow */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full opacity-[0.12] dark:opacity-[0.18]"
          style={{
            background: 'radial-gradient(circle, var(--accent-base) 0%, transparent 70%)',
          }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-20 w-80 h-80 rounded-full opacity-[0.08] dark:opacity-[0.14]"
          style={{
            background: 'radial-gradient(circle, #3B82F6 0%, transparent 70%)',
          }}
        />
        {/* Subtle grid dot overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.2]"
          style={{
            backgroundImage: 'radial-gradient(rgb(var(--border-strong)) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            maskImage: 'linear-gradient(to bottom right, transparent 10%, black 90%)',
            WebkitMaskImage: 'linear-gradient(to bottom right, transparent 10%, black 90%)',
          }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          {/* Left: Greeting & Live Clock */}
          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface/80 backdrop-blur-sm border border-border text-text-secondary shadow-subtle tabular-nums">
                <Calendar className="w-3 h-3 text-copper-600" />
                <span>{todayFormatted}</span>
                <span className="text-border-strong">·</span>
                <span className="font-mono font-semibold text-text-primary">{timeFormatted}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-semibold uppercase tracking-wider bg-copper-50 text-copper-800 border border-copper-600/20">
                <span className="w-1.5 h-1.5 rounded-full bg-copper-600 animate-pulse" />
                {isAdmin ? 'Admin Console' : 'Engineer Workspace'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-[28px] font-semibold text-text-primary tracking-tight leading-tight">
              {greeting}, <span className="text-copper-700">{firstName}</span>
            </h1>

            <p className="text-xs sm:text-[13px] text-text-secondary max-w-xl leading-relaxed">
              {isAdmin
                ? 'Live command center for active hardware builds, sprint velocity, overdue escalations, and engineering capacity.'
                : 'Your focused command center for priority builds, daily bench plans, and logged engineering hours.'}
            </p>
          </div>

          {/* Right: Quick Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={triggerQuickSearch}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-surface/90 backdrop-blur-sm hover:bg-surface-hover hover:border-border-strong text-xs font-medium text-text-secondary hover:text-text-primary transition-all shadow-subtle"
              title="Open Quick Search (Cmd/Ctrl + K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick Search</span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-[10px] font-mono text-text-muted">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface/90 backdrop-blur-sm hover:bg-surface-hover hover:border-border-strong text-xs font-medium text-text-primary transition-all shadow-subtle"
            >
              <FolderOpen className="w-3.5 h-3.5 text-copper-600" />
              <span>Projects</span>
            </Link>

            <Link
              to="/settings"
              className="inline-flex items-center justify-center p-2 rounded-xl border border-border bg-surface/90 backdrop-blur-sm hover:bg-surface-hover hover:border-border-strong text-text-secondary hover:text-text-primary transition-all shadow-subtle"
              title="Workspace Settings"
              aria-label="Workspace Settings"
            >
              <Settings className="w-4 h-4" />
            </Link>

            <Link
              to="/tasks"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-copper-600 hover:bg-copper-700 text-white text-xs font-semibold transition-all shadow-subtle hover:shadow-card"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Task</span>
            </Link>
          </div>
        </div>

        {/* Admin Operations Sub-Bar */}
        {isAdmin && (
          <div className="relative mt-5 pt-4 border-t border-border/70 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-text-muted uppercase tracking-wider">
              Team Dispatch Controls
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={isSendingReminder}
                onClick={() => handleTriggerReminders('morning')}
                className="text-[11.5px] font-medium px-3 py-1.5 rounded-lg border border-border bg-surface/90 hover:bg-surface-hover hover:border-border-strong text-text-primary disabled:opacity-50 transition-all inline-flex items-center gap-1.5"
                title="Send Morning Login Reminder"
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Morning Kickoff</span>
              </button>
              <button
                type="button"
                disabled={isSendingReminder}
                onClick={() => handleTriggerReminders('evening')}
                className="text-[11.5px] font-medium px-3 py-1.5 rounded-lg border border-border bg-surface/90 hover:bg-surface-hover hover:border-border-strong text-text-primary disabled:opacity-50 transition-all inline-flex items-center gap-1.5"
                title="Send Evening Git Push & Update Reminder"
              >
                <Sunset className="w-3.5 h-3.5 text-orange-500" />
                <span>Evening Wrap-up</span>
              </button>
              <button
                type="button"
                disabled={isSendingReminder}
                onClick={() => handleTriggerReminders('stale')}
                className="text-[11.5px] font-medium px-3 py-1.5 rounded-lg border border-copper-600/30 bg-copper-50 hover:bg-copper-100 text-copper-800 disabled:opacity-50 transition-all inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5 text-copper-700" />
                <span>Send Stale Reminders</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ======================================================== */}
      {/* QUICK LAUNCHPAD STRIP                                    */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {launchpadItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group relative flex items-center gap-3 p-3.5 rounded-xl border border-border bg-surface hover:border-copper-600/35 hover:shadow-card hover:-translate-y-[1px] transition-all duration-150"
            >
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${item.iconBg}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-text-primary group-hover:text-copper-700 transition-colors truncate">
                    {item.label}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-text-muted opacity-0 -translate-x-0.5 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-copper-600 transition-all shrink-0" />
                </div>
                <span className="text-[10.5px] text-text-muted truncate block">
                  {item.subtitle}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* ======================================================== */}
      {/* 1. INDIVIDUAL ENGINEER VIEW                              */}
      {/* ======================================================== */}
      {!isAdmin ? (
        <div className="flex flex-col gap-5">
          {/* Top Row: Focus Project & Work Hours */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Spotlight Card: Priority Project */}
            <div className="lg:col-span-2 rounded-2xl border border-border bg-surface p-6 shadow-subtle hover:border-copper-600/30 hover:shadow-card transition-all relative overflow-hidden flex flex-col justify-between">
              <div
                className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full opacity-[0.09]"
                style={{
                  background: 'radial-gradient(circle, var(--accent-base) 0%, transparent 70%)',
                }}
              />
              <div className="absolute -bottom-6 -right-4 opacity-[0.04] pointer-events-none">
                <Cpu className="w-44 h-44 text-copper-600" />
              </div>

              <div className="relative">
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-copper-50 text-copper-800 border border-copper-600/20">
                    <Sparkles className="w-3 h-3 text-copper-600" />
                    Priority Focus Project
                  </span>
                  {priorityProject && (
                    <Badge variant="project" value={priorityProject.status} size="sm" />
                  )}
                </div>

                {isLoadingProjects ? (
                  <div className="py-12 flex justify-center">
                    <Spinner size="sm" />
                  </div>
                ) : priorityProject ? (
                  <div>
                    <h2 className="text-xl font-semibold text-text-primary tracking-tight">
                      {priorityProject.name}
                    </h2>
                    <p className="text-xs text-text-secondary mt-1.5 line-clamp-2 max-w-xl leading-relaxed">
                      {priorityProject.description ||
                        priorityProject.objectives ||
                        'Active engineering project.'}
                    </p>

                    <div className="mt-5 p-4 rounded-xl bg-surface-subtle/80 border border-border">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-medium text-text-secondary">Overall Completion</span>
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
                  <div className="py-10 text-center text-text-muted text-xs rounded-xl border border-dashed border-border bg-surface-subtle/40">
                    No active projects assigned yet.
                  </div>
                )}
              </div>

              <div className="relative mt-5 pt-3.5 border-t border-border flex items-center justify-between text-xs">
                <span className="text-text-muted tabular-nums">
                  {priorityProject?.target_date
                    ? `Target deadline · ${formatDate(priorityProject.target_date, 'MMM d, yyyy')}`
                    : 'Active sprint cycle'}
                </span>
                {priorityProject && (
                  <Link
                    to={`/projects/${priorityProject.id}`}
                    className="font-semibold text-copper-700 hover:text-copper-800 inline-flex items-center gap-1 transition-colors"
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
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle hover:border-copper-600/30 transition-all flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                    Today&apos;s Hours
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-copper-50 border border-copper-600/15 flex items-center justify-center text-copper-600">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>

                <div className="my-3.5">
                  <div className="flex items-baseline gap-2 mb-2.5">
                    <span className="text-3xl font-semibold font-mono tabular-nums tracking-tight text-text-primary leading-none">
                      {hoursLoggedToday.toFixed(1)}
                    </span>
                    <span className="text-xs text-text-muted font-mono tabular-nums">
                      / 8.0h daily target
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
                    Week total:{' '}
                    <strong className="text-text-primary">{hoursThisWeek.toFixed(1)}h</strong>
                  </span>
                  <Link
                    to="/timesheet"
                    className="font-sans font-semibold text-copper-700 hover:text-copper-800 inline-flex items-center gap-1"
                  >
                    Log <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Status Breakdown */}
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
                <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block mb-3">
                  My Task Breakdown
                </span>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <span className="text-[10px] text-blue-700 dark:text-blue-400 font-medium block">
                      Active
                    </span>
                    <span className="text-lg font-semibold font-mono tabular-nums text-text-primary">
                      {pendingByStatus.in_progress}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                    <span className="text-[10px] text-rose-700 dark:text-rose-400 font-medium block">
                      Blocked
                    </span>
                    <span className="text-lg font-semibold font-mono tabular-nums text-text-primary">
                      {pendingByStatus.blocked}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20">
                    <span className="text-[10px] text-violet-700 dark:text-violet-400 font-medium block">
                      Review
                    </span>
                    <span className="text-lg font-semibold font-mono tabular-nums text-text-primary">
                      {pendingByStatus.in_review}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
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
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-copper-50 flex items-center justify-center text-copper-600">
                      <CheckSquare className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="font-semibold text-text-primary text-sm">Today&apos;s Day Plan</h3>
                  </div>
                  <span className="text-[11px] font-medium text-text-muted bg-surface-subtle border border-border px-2 py-0.5 rounded-full font-mono tabular-nums">
                    {dayPlan.filter((i) => i.completed).length}/{dayPlan.length} done
                  </span>
                </div>

                <div className="flex flex-col gap-2 max-h-[268px] overflow-y-auto pr-1">
                  {dayPlan.length === 0 ? (
                    <p className="text-xs text-text-muted py-8 text-center border border-dashed border-border rounded-xl bg-surface-subtle/40">
                      Your day plan is empty. Add your daily engineering goals below.
                    </p>
                  ) : (
                    dayPlan.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs transition-all ${
                          item.completed
                            ? 'bg-surface-subtle/70 border-border text-text-muted line-through'
                            : 'bg-surface border-border hover:border-copper-600/35 text-text-primary'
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
                          className="text-text-muted hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md hover:bg-rose-500/10 transition-colors shrink-0"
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
                  className="px-3.5 py-2 bg-copper-600 hover:bg-copper-700 disabled:opacity-50 text-white rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors shadow-subtle"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>

            {/* High Priority Tasks */}
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
                      <AlertOctagon className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="font-semibold text-text-primary text-sm">High Priority Queue</h3>
                  </div>
                  <Link
                    to="/tasks"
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
                    <p className="text-xs text-text-muted py-10 text-center border border-dashed border-border rounded-xl bg-surface-subtle/40">
                      No urgent or critical tasks pending right now.
                    </p>
                  ) : (
                    priorityTasks.slice(0, 5).map((task) => (
                      <div
                        key={task.id}
                        className="p-3 rounded-xl border border-border hover:border-copper-600/35 bg-surface hover:bg-surface-hover/40 transition-all flex items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono tabular-nums text-[10px] text-text-muted font-semibold">
                              ENG-
                              {task.task_number
                                ? task.task_number.toString().padStart(3, '0')
                                : task.id.slice(0, 4)}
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
                          className="px-2 py-1.5 rounded-lg border border-border bg-surface-subtle hover:bg-copper-50 hover:text-copper-800 hover:border-copper-600/30 text-text-secondary text-[11px] font-medium inline-flex items-center gap-1 transition-colors shrink-0"
                          title="Add to Day Plan"
                        >
                          <Plus className="w-3 h-3" />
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
                  to="/tasks"
                  className="text-copper-700 hover:text-copper-800 font-semibold inline-flex items-center gap-1"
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
            {/* Active Projects */}
            <div className="group relative overflow-hidden bg-surface p-5 rounded-2xl border border-border shadow-subtle hover:border-copper-600/35 hover:shadow-card transition-all">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                    Active Projects
                  </span>
                  <div className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-text-primary mt-1.5">
                    {isLoadingStats ? <Spinner size="sm" /> : stats?.active_projects || 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-copper-50 border border-copper-600/15 flex items-center justify-center text-copper-600 shrink-0 group-hover:scale-105 transition-transform">
                  <FolderOpen className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px] text-text-muted tabular-nums">
                <span>Total portfolio</span>
                <span className="font-medium text-text-secondary">
                  {projectsData?.total || 0} projects
                </span>
              </div>
            </div>

            {/* Open Tasks */}
            <div className="group relative overflow-hidden bg-surface p-5 rounded-2xl border border-border shadow-subtle hover:border-blue-500/35 hover:shadow-card transition-all">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                    Open Tasks
                  </span>
                  <div className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-text-primary mt-1.5">
                    {isLoadingStats ? <Spinner size="sm" /> : openTaskCount}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 group-hover:scale-105 transition-transform">
                  <CheckSquare className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] text-text-muted tabular-nums">
                  <span>Completion rate</span>
                  <span className="font-mono font-semibold text-text-secondary">
                    {completionPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Overdue Tasks */}
            <div
              className={`group relative overflow-hidden bg-surface p-5 rounded-2xl border shadow-subtle transition-all hover:shadow-card ${
                overdueCount > 0
                  ? 'border-rose-500/30 hover:border-rose-500/50'
                  : 'border-border hover:border-border-strong'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                    Overdue Tasks
                  </span>
                  <div
                    className={`text-2xl font-semibold font-mono tabular-nums tracking-tight mt-1.5 ${
                      overdueCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-text-primary'
                    }`}
                  >
                    {isLoadingStats ? <Spinner size="sm" /> : overdueCount}
                  </div>
                </div>
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                    overdueCount > 0
                      ? 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                      : 'bg-surface-subtle border-border text-text-muted'
                  }`}
                >
                  <AlertOctagon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px]">
                <span className="text-text-muted">Schedule status</span>
                <span
                  className={`font-medium ${
                    overdueCount > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {overdueCount > 0 ? 'Action needed' : 'On track'}
                </span>
              </div>
            </div>

            {/* Logged This Week */}
            <div className="group relative overflow-hidden bg-surface p-5 rounded-2xl border border-border shadow-subtle hover:border-emerald-500/35 hover:shadow-card transition-all">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                    Logged This Week
                  </span>
                  <div className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-text-primary mt-1.5">
                    {isLoadingStats ? <Spinner size="sm" /> : `${stats?.hours_logged_this_week || 0}h`}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-105 transition-transform">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px] text-text-muted">
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                  Bench &amp; lab hours
                </span>
                <Link
                  to="/reports"
                  className="font-medium text-copper-700 hover:text-copper-800"
                >
                  Reports
                </Link>
              </div>
            </div>
          </div>

          {/* Admin Mid Section: Task Distribution, Active Projects, Team Workload */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Task Status Distribution Donut */}
            <div className="bg-surface p-5 rounded-2xl border border-border shadow-subtle flex flex-col">
              <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-border">
                <h3 className="font-semibold text-text-primary text-sm">Task Distribution</h3>
                <Link
                  to="/tasks"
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
            <div className="bg-surface p-5 rounded-2xl border border-border shadow-subtle flex flex-col">
              <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-border">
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
                <p className="text-xs text-text-muted py-12 text-center border border-dashed border-border rounded-xl bg-surface-subtle/40">
                  No active projects yet.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {(projectsData?.items || []).slice(0, 5).map((project) => {
                    const pct = project.task_count
                      ? Math.round(((project.completed_task_count || 0) / project.task_count) * 100)
                      : 0;
                    return (
                      <Link
                        key={project.id}
                        to={`/projects/${project.id}`}
                        className="group p-3.5 rounded-xl border border-border bg-surface-subtle/50 hover:bg-surface-hover/60 hover:border-copper-600/35 transition-all flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-xs text-text-primary group-hover:text-copper-700 truncate transition-colors">
                            {project.name}
                          </span>
                          <Badge variant="project" value={project.status} size="sm" />
                        </div>
                        <ProgressBar value={pct} size="sm" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Team Workload Bar Chart */}
            <div className="bg-surface p-5 rounded-2xl border border-border shadow-subtle flex flex-col">
              <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-border">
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
                <p className="text-xs text-text-muted py-12 text-center border border-dashed border-border rounded-xl bg-surface-subtle/40">
                  No workload data available.
                </p>
              )}
            </div>
          </div>

          {/* Activity Stream */}
          <div className="bg-surface p-5 rounded-2xl border border-border shadow-subtle">
            <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-border">
              <h3 className="font-semibold text-text-primary text-sm flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-copper-50 flex items-center justify-center text-copper-600">
                  <Activity className="w-3.5 h-3.5" />
                </div>
                <span>Recent Engineering Activity</span>
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-text-muted bg-surface-subtle border border-border px-2 py-0.5 rounded-full">
                {activities.slice(0, 8).length} events
              </span>
            </div>
            {isLoadingActivity ? (
              <div className="py-8 flex justify-center">
                <Spinner size="sm" />
              </div>
            ) : activities.length === 0 ? (
              <p className="text-xs text-text-muted py-10 text-center border border-dashed border-border rounded-xl bg-surface-subtle/40">
                No recent activity recorded yet.
              </p>
            ) : (
              <div className="relative pl-5 flex flex-col gap-1">
                <div className="absolute left-[7px] top-3 bottom-3 w-px bg-border" />
                {activities.slice(0, 8).map((act: any) => (
                  <div
                    key={act.id}
                    className="relative py-2 px-2.5 -mr-2.5 rounded-lg flex items-center justify-between gap-4 hover:bg-surface-hover/50 transition-colors text-xs"
                  >
                    <span className="w-2 h-2 rounded-full bg-copper-600 ring-4 ring-surface absolute -left-[16.5px] shrink-0" />
                    <span className="text-text-primary truncate">{act.message}</span>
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
