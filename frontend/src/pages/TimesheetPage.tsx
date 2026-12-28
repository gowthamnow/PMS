import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { TimeEntry, Task } from '../types';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { DatePicker } from '../components/ui/DatePicker';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import {
  format,
  startOfWeek,
  endOfWeek,
  addDays,
  addWeeks,
  subWeeks,
  isSameDay,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
  ListChecks,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';

const WEEKLY_TARGET_HOURS = 40;

export const TimesheetPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [currentWeekDate, setCurrentWeekDate] = useState<Date>(new Date());
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  // Form states
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [logDate, setLogDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [logHours, setLogHours] = useState('');
  const [logDescription, setLogDescription] = useState('');

  // Calculate week range (Monday to Sunday)
  const weekStart = startOfWeek(currentWeekDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentWeekDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));
  const weekRangeLabel = `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d, yyyy')}`;

  // Fetch Time Entries for the week
  const fromDate = format(weekStart, 'yyyy-MM-dd');
  const toDate = format(weekEnd, 'yyyy-MM-dd');

  const {
    data: timeEntries = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['time-entries', { from_date: fromDate, to_date: toDate }],
    queryFn: () =>
      api.tasks.getTimeEntries({
        from_date: fromDate,
        to_date: toDate,
      }),
  });

  // Fetch available tasks for logging modal
  const { data: tasksData } = useQuery({
    queryKey: ['tasks', { page: 1, page_size: 100 }],
    queryFn: () => api.tasks.getTasks({ page: 1, page_size: 100 }),
  });

  // Add Time Entry Mutation
  const addEntryMutation = useMutation({
    mutationFn: (data: {
      task_id: string;
      work_date: string;
      duration_hours: number;
      description?: string;
    }) => api.tasks.addTimeEntry(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time-entries'] });
      setIsLogModalOpen(false);
      setSelectedTaskId('');
      setLogHours('');
      setLogDescription('');
      toast.success('Time entry logged');
    },
    onError: () => toast.error('Failed to log time entry'),
  });

  // Delete Time Entry Mutation
  const deleteEntryMutation = useMutation({
    mutationFn: (id: string) => api.tasks.deleteTimeEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time-entries'] });
      toast.success('Time entry removed');
    },
    onError: () => toast.error('Failed to remove time entry'),
  });

  // Aggregate time entries by Task
  const safeTimeEntries: TimeEntry[] = Array.isArray(timeEntries)
    ? timeEntries
    : ((timeEntries as any)?.items || []);

  const taskMap = new Map<
    string,
    { task: Task; days: Record<string, number>; total: number; entries: TimeEntry[] }
  >();

  safeTimeEntries.forEach((entry) => {
    const taskId = entry.task_id || entry.task?.id || 'unassigned';
    const taskName = entry.task?.title || 'General Engineering Support';
    const entryDate = entry.work_date.slice(0, 10);

    if (!taskMap.has(taskId)) {
      taskMap.set(taskId, {
        task: entry.task || ({ id: taskId, title: taskName, task_number: 0 } as Task),
        days: {},
        total: 0,
        entries: [],
      });
    }

    const row = taskMap.get(taskId)!;
    row.days[entryDate] = (row.days[entryDate] || 0) + Number(entry.duration_hours);
    row.total += Number(entry.duration_hours);
    row.entries.push(entry);
  });

  const taskRows = Array.from(taskMap.values());

  // Daily totals
  const dailyTotals = weekDays.map((day) => {
    const dStr = format(day, 'yyyy-MM-dd');
    return safeTimeEntries
      .filter((e) => e.work_date && e.work_date.slice(0, 10) === dStr)
      .reduce((sum, e) => sum + Number(e.duration_hours || 0), 0);
  });

  const totalWeeklyHours = dailyTotals.reduce((a, b) => a + b, 0);
  const loggedDays = dailyTotals.filter((h) => h > 0).length;
  const dailyAverage = loggedDays > 0 ? totalWeeklyHours / loggedDays : 0;
  const sortedEntries = [...safeTimeEntries].sort((a, b) =>
    String(b.work_date).localeCompare(String(a.work_date))
  );

  if (error) {
    return (
      <ErrorState
        title="Could not load timesheet"
        message="Please verify server availability and try again."
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header and Week Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
            Engineering Timesheet
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Log bench time, PCB routing, firmware programming, and hardware verification hours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Week Navigation */}
          <div className="flex items-center gap-1 bg-surface border border-border rounded-lg p-1 shadow-subtle text-xs">
            <button
              type="button"
              onClick={() => setCurrentWeekDate(subWeeks(currentWeekDate, 1))}
              className="p-1 hover:bg-surface-hover rounded text-text-muted hover:text-text-primary transition-colors"
              title="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 font-medium text-text-primary whitespace-nowrap tabular-nums">
              {weekRangeLabel}
            </span>
            <button
              type="button"
              onClick={() => setCurrentWeekDate(addWeeks(currentWeekDate, 1))}
              className="p-1 hover:bg-surface-hover rounded text-text-muted hover:text-text-primary transition-colors"
              title="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentWeekDate(new Date())}
              className="text-[11px] font-medium text-copper-700 hover:bg-copper-50 px-2 py-1 rounded border border-copper-200/60 dark:border-copper-500/30 ml-1 transition-colors"
            >
              Today
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsLogModalOpen(true)}
          >
            Log Hours
          </Button>
        </div>
      </div>

      {/* Weekly KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border hover:border-border-strong rounded-xl p-5 shadow-card transition-all flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span className="font-medium">Weekly Total</span>
            <div className="w-8 h-8 rounded-lg bg-copper-50 border border-copper-200/60 dark:border-copper-500/30 flex items-center justify-center text-copper-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-text-primary tabular-nums">
              {totalWeeklyHours.toFixed(totalWeeklyHours % 1 === 0 ? 0 : 1)}h
            </span>
            <span className="text-xs text-text-muted tabular-nums">
              / {WEEKLY_TARGET_HOURS}h target
            </span>
          </div>
          <ProgressBar
            value={totalWeeklyHours}
            max={WEEKLY_TARGET_HOURS}
            size="sm"
            showPercentage={false}
            variant={totalWeeklyHours >= WEEKLY_TARGET_HOURS ? 'green' : 'copper'}
          />
        </div>

        <div className="bg-surface border border-border hover:border-border-strong rounded-xl p-5 shadow-card transition-all flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span className="font-medium">Daily Average</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-text-primary tabular-nums">
              {dailyAverage.toFixed(1)}h
            </span>
            <span className="text-xs text-text-muted tabular-nums">
              across {loggedDays} active {loggedDays === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>

        <div className="bg-surface border border-border hover:border-border-strong rounded-xl p-5 shadow-card transition-all flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span className="font-medium">Tasks Logged</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ListChecks className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-text-primary tabular-nums">
              {taskRows.length}
            </span>
            <span className="text-xs text-text-muted tabular-nums">
              {safeTimeEntries.length} total {safeTimeEntries.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
        </div>
      </div>

      {/* Timesheet Grid */}
      <div className="bg-surface border border-border rounded-xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-subtle/70 font-semibold text-text-secondary uppercase tracking-wider">
                <th className="px-4 py-3 min-w-[240px]">Engineering Task</th>
                {weekDays.map((day) => {
                  const isToday = isSameDay(day, new Date());
                  return (
                    <th
                      key={day.toISOString()}
                      className={`w-24 px-3 py-3 text-center ${
                        isToday ? 'bg-copper-50 text-copper-800 border-b-2 border-copper-600' : ''
                      }`}
                    >
                      <span className="block text-[11px] font-semibold">{format(day, 'EEE')}</span>
                      <span className="block text-[10px] text-text-muted font-mono font-normal tabular-nums mt-0.5">
                        {format(day, 'MMM d')}
                      </span>
                    </th>
                  );
                })}
                <th className="w-24 px-4 py-3 text-right bg-surface-subtle">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center">
                    <Spinner size="md" />
                  </td>
                </tr>
              ) : taskRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center text-text-muted">
                    No hours logged for this week. Click <strong className="text-text-secondary">Log Hours</strong> to record your work.
                  </td>
                </tr>
              ) : (
                taskRows.map((row) => (
                  <tr key={row.task.id} className="hover:bg-surface-hover/60 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-text-primary line-clamp-1">
                          {row.task.title}
                        </span>
                        {Boolean(row.task?.task_number && row.task.task_number > 0) && (
                          <span className="font-mono text-[10px] text-copper-700 tabular-nums mt-0.5">
                            #ENG-{row.task.task_number.toString().padStart(3, '0')}
                          </span>
                        )}
                      </div>
                    </td>

                    {weekDays.map((day) => {
                      const dStr = format(day, 'yyyy-MM-dd');
                      const hours = row.days[dStr];
                      const isToday = isSameDay(day, new Date());

                      return (
                        <td
                          key={dStr}
                          className={`px-3 py-3 text-center font-mono tabular-nums ${
                            isToday ? 'bg-copper-50/40' : ''
                          }`}
                        >
                          {hours ? (
                            <span className="inline-flex px-2 py-0.5 bg-copper-50 text-copper-800 border border-copper-200/60 dark:border-copper-500/30 rounded-md font-semibold text-[11px]">
                              {hours}h
                            </span>
                          ) : (
                            <span className="text-text-muted/40">—</span>
                          )}
                        </td>
                      );
                    })}

                    <td className="px-4 py-3 text-right font-mono font-semibold text-copper-700 bg-surface-subtle/40 tabular-nums">
                      {row.total}h
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {/* Total Row */}
            <tfoot>
              <tr className="border-t-2 border-border bg-surface-subtle font-semibold text-xs">
                <td className="px-4 py-3 uppercase tracking-wider text-text-secondary">
                  Daily Totals
                </td>
                {dailyTotals.map((tot, idx) => (
                  <td
                    key={idx}
                    className={`px-3 py-3 text-center font-mono tabular-nums ${
                      tot > 0 ? 'text-text-primary' : 'text-text-muted'
                    }`}
                  >
                    {tot}h
                  </td>
                ))}
                <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-copper-800 bg-copper-50 tabular-nums">
                  {totalWeeklyHours}h
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Logged Entries Detail List (with delete support) */}
      {sortedEntries.length > 0 && (
        <div className="bg-surface border border-border rounded-xl shadow-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h2 className="text-xs font-semibold text-text-primary uppercase tracking-wider">
              Entry Log ({sortedEntries.length})
            </h2>
            <span className="text-[11px] text-text-muted tabular-nums">{weekRangeLabel}</span>
          </div>
          <div className="divide-y divide-border">
            {sortedEntries.map((entry) => (
              <div
                key={entry.id}
                className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-surface-hover/50 transition-colors text-xs"
              >
                <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                  <span className="font-mono text-[11px] text-text-muted tabular-nums shrink-0 w-24">
                    {entry.work_date.slice(0, 10)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-text-primary truncate">
                      {entry.task?.title || 'General Engineering Support'}
                    </p>
                    {entry.description && (
                      <p className="text-[11px] text-text-secondary truncate mt-0.5">
                        {entry.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono font-semibold text-copper-700 tabular-nums">
                    {Number(entry.duration_hours)}h
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteEntryMutation.mutate(entry.id)}
                    disabled={deleteEntryMutation.isPending}
                    className="p-1.5 rounded-md text-text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    title="Delete time entry"
                    aria-label="Delete time entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log Time Modal */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        title="Log Engineering Work Hours"
        description="Select an active task and specify duration and bench description."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setIsLogModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedTaskId || !logHours || parseFloat(logHours) <= 0}
              isLoading={addEntryMutation.isPending}
              onClick={() =>
                addEntryMutation.mutate({
                  task_id: selectedTaskId,
                  work_date: logDate,
                  duration_hours: parseFloat(logHours),
                  description: logDescription,
                })
              }
            >
              Submit Time Entry
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Select
            label="Engineering Task"
            required
            value={selectedTaskId}
            onChange={(e) => setSelectedTaskId(e.target.value)}
          >
            <option value="" className="bg-surface text-text-primary">
              Select a task
            </option>
            {tasksData?.items?.map((t) => (
              <option key={t.id} value={t.id} className="bg-surface text-text-primary">
                #ENG-{t.task_number ? t.task_number.toString().padStart(3, '0') : t.id ? t.id.slice(0, 6) : '000'}: {t.title}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DatePicker
              label="Work Date"
              required
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
            />
            <Input
              label="Duration (Hours)"
              type="number"
              step="0.25"
              min="0.25"
              required
              placeholder="e.g. 3.5"
              value={logHours}
              onChange={(e) => setLogHours(e.target.value)}
            />
          </div>

          <Input
            label="Work Summary / Bench Notes"
            placeholder="e.g. Impedance matched RF trace layout and DRC check"
            value={logDescription}
            onChange={(e) => setLogDescription(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
};
