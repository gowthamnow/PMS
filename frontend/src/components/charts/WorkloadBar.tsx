import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { WorkloadItem } from '../../types';
import { BarChart3 } from 'lucide-react';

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
      <div className="bg-surface/95 backdrop-blur-sm border border-border-strong shadow-elevated rounded-xl p-3 text-xs min-w-[196px]">
        <p className="font-semibold text-text-primary mb-2 pb-1.5 border-b border-border">
          {item.fullName}
        </p>
        <div className="flex flex-col gap-1.5 text-[11px] text-text-secondary">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              To Do
            </span>
            <span className="font-mono tabular-nums font-medium text-text-primary">{item.Todo}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              In Progress
            </span>
            <span className="font-mono tabular-nums font-medium text-text-primary">
              {item.InProgress}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-500" />
              In Review
            </span>
            <span className="font-mono tabular-nums font-medium text-text-primary">
              {item.InReview}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Blocked
            </span>
            <span className="font-mono tabular-nums font-medium text-text-primary">
              {item.Blocked}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Done
            </span>
            <span className="font-mono tabular-nums font-medium text-text-primary">{item.Done}</span>
          </div>
          <div className="border-t border-border mt-1 pt-2 font-semibold text-text-primary flex items-center justify-between gap-4">
            <span className="tabular-nums">Total: {item.total}</span>
            <span className="font-mono tabular-nums text-copper-700 bg-copper-50 px-1.5 py-0.5 rounded border border-copper-600/20">
              {item.hours}h
            </span>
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
      <div className="h-[210px] flex flex-col items-center justify-center gap-2 text-text-muted rounded-lg border border-dashed border-border bg-surface-subtle/40">
        <BarChart3 className="w-6 h-6 opacity-40" />
        <span className="text-xs">No team workload data available</span>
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

  const chartHeight = Math.max(204, chartData.length * 40);

  return (
    <div className={`w-full ${className || ''}`}>
      <div style={{ height: `${chartHeight}px` }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 6, right: 16, left: 4, bottom: 4 }}
            barCategoryGap="26%"
          >
            <CartesianGrid
              horizontal={false}
              strokeDasharray="3 3"
              stroke="rgb(var(--border-default))"
            />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fontSize: 11, fill: 'rgb(var(--text-muted))' }}
              axisLine={{ stroke: 'rgb(var(--border-default))' }}
              tickLine={false}
            />
            <YAxis
              dataKey="name"
              type="category"
              tick={{ fontSize: 11, fill: 'rgb(var(--text-secondary))', fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              width={72}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'rgb(var(--bg-hover))', opacity: 0.5, radius: 6 }}
            />
            <Legend
              wrapperStyle={{
                fontSize: '11px',
                paddingTop: '10px',
                color: 'rgb(var(--text-secondary))',
              }}
              iconSize={8}
              iconType="circle"
            />
            <Bar dataKey="Todo" stackId="a" fill="#64748B" name="To Do" stroke="rgb(var(--bg-surface))" strokeWidth={1} />
            <Bar dataKey="InProgress" stackId="a" fill="#3B82F6" name="In Progress" stroke="rgb(var(--bg-surface))" strokeWidth={1} />
            <Bar dataKey="InReview" stackId="a" fill="#8B5CF6" name="In Review" stroke="rgb(var(--bg-surface))" strokeWidth={1} />
            <Bar dataKey="Blocked" stackId="a" fill="#EF4444" name="Blocked" stroke="rgb(var(--bg-surface))" strokeWidth={1} />
            <Bar
              dataKey="Done"
              stackId="a"
              fill="#10B981"
              name="Done"
              radius={[0, 5, 5, 0]}
              stroke="rgb(var(--bg-surface))"
              strokeWidth={1}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
