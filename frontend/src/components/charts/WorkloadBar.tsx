import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import { WorkloadItem } from '../../types';

export interface WorkloadBarProps {
  data: WorkloadItem[];
  className?: string;
}

interface ChartRow {
  name: string;
  fullName: string;
  Todo: number;
  InProgress: number;
  InReview: number;
  Blocked: number;
  Done: number;
  total: number;
  hours: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartRow }>;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-surface border border-border shadow-elevated rounded-lg p-3 text-xs min-w-[180px]">
        <p className="font-semibold text-text-primary mb-2 pb-1.5 border-b border-border">
          {item.fullName}
        </p>
        <div className="flex flex-col gap-1 text-[11px] text-text-secondary">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              To Do
            </span>
            <span className="font-mono tabular-nums text-text-primary">{item.Todo}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              In Progress
            </span>
            <span className="font-mono tabular-nums text-text-primary">{item.InProgress}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-violet-600" />
              In Review
            </span>
            <span className="font-mono tabular-nums text-text-primary">{item.InReview}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              Blocked
            </span>
            <span className="font-mono tabular-nums text-text-primary">{item.Blocked}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-600" />
              Done
            </span>
            <span className="font-mono tabular-nums text-text-primary">{item.Done}</span>
          </div>
          <div className="border-t border-border mt-1.5 pt-1.5 font-semibold text-text-primary flex items-center justify-between gap-4">
            <span className="tabular-nums">Total: {item.total}</span>
            <span className="font-mono tabular-nums text-copper-700">{item.hours}h</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export const WorkloadBar: React.FC<WorkloadBarProps> = ({ data, className }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-xs text-text-muted">
        No team workload data available
      </div>
    );
  }

  const chartData: ChartRow[] = data.map((item: any) => {
    const fullName =
      item.full_name ||
      item.user?.full_name ||
      item.username ||
      item.user?.username ||
      'Engineer';
    return {
      name: fullName.split(' ')[0],
      fullName,
      Todo: item.todo || 0,
      InProgress: item.in_progress || 0,
      InReview: item.in_review || 0,
      Blocked: item.blocked || 0,
      Done: item.done || 0,
      total: item.total || item.task_count || 0,
      hours: item.hours_this_week || item.hours || 0,
    };
  });

  const chartHeight = Math.max(200, chartData.length * 38);

  return (
    <div className={`w-full ${className || ''}`}>
      <div style={{ height: `${chartHeight}px` }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
          >
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fontSize: 11, fill: 'rgb(var(--text-muted))' }}
              axisLine={{ stroke: 'rgb(var(--border-default))' }}
              tickLine={{ stroke: 'rgb(var(--border-default))' }}
            />
            <YAxis
              dataKey="name"
              type="category"
              tick={{ fontSize: 11, fill: 'rgb(var(--text-secondary))' }}
              axisLine={false}
              tickLine={false}
              width={72}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'rgb(var(--bg-hover))', opacity: 0.6 }}
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '10px', color: 'rgb(var(--text-secondary))' }}
              iconSize={8}
              iconType="circle"
            />
            <Bar dataKey="Todo" stackId="a" fill="#64748B" name="To Do" radius={[0, 0, 0, 0]} />
            <Bar dataKey="InProgress" stackId="a" fill="#2563EB" name="In Progress" />
            <Bar dataKey="InReview" stackId="a" fill="#7C3AED" name="In Review" />
            <Bar dataKey="Blocked" stackId="a" fill="#DC2626" name="Blocked" />
            <Bar dataKey="Done" stackId="a" fill="#16A34A" name="Done" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
