import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { TaskStatus } from '../../types';
import { STATUS_LABELS } from '../../lib/constants';
import { PieChart as PieChartIcon } from 'lucide-react';

const STATUS_CHART_COLORS: Record<TaskStatus, string> = {
  TODO: '#64748B',
  IN_PROGRESS: '#3B82F6',
  IN_REVIEW: '#8B5CF6',
  BLOCKED: '#EF4444',
  DONE: '#10B981',
};

export interface ProgressDonutProps {
  tasksByStatus: Record<TaskStatus, number>;
  className?: string;
}

interface TooltipPayloadItem {
  payload: {
    name: string;
    status: TaskStatus;
    value: number;
    color: string;
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  total: number;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, total }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
    return (
      <div className="bg-surface/95 backdrop-blur-sm border border-border-strong shadow-elevated rounded-lg px-3 py-2 text-xs">
        <p className="font-medium text-text-primary flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full inline-block shrink-0 ring-2 ring-surface"
            style={{ backgroundColor: item.color }}
          />
          <span>{item.name}</span>
          <span className="font-mono tabular-nums font-semibold text-text-primary ml-1">
            {item.value}
          </span>
          <span className="font-mono tabular-nums text-[11px] text-text-muted">({pct}%)</span>
        </p>
      </div>
    );
  }
  return null;
};

export const ProgressDonut: React.FC<ProgressDonutProps> = ({ tasksByStatus, className }) => {
  const data = (Object.keys(STATUS_LABELS) as TaskStatus[]).map((st) => ({
    name: STATUS_LABELS[st],
    status: st,
    value: tasksByStatus[st] || 0,
    color: STATUS_CHART_COLORS[st],
  }));

  const chartData = data.filter((d) => d.value > 0);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className={`w-full flex flex-col items-center justify-center ${className || ''}`}>
      <div className="w-full h-[188px] relative">
        {total === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-text-muted">
            <div className="w-24 h-24 rounded-full border-2 border-dashed border-border-strong/70 flex items-center justify-center bg-surface-subtle/50">
              <PieChartIcon className="w-6 h-6 opacity-40" />
            </div>
            <span className="text-xs">No task data yet</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={78}
                paddingAngle={chartData.length > 1 ? 3 : 0}
                cornerRadius={5}
                dataKey="value"
                stroke="rgb(var(--bg-surface))"
                strokeWidth={2}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.status} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip total={total} />} />
            </PieChart>
          </ResponsiveContainer>
        )}
        {total > 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-semibold font-mono tabular-nums text-text-primary leading-none tracking-tight">
              {total}
            </span>
            <span className="text-[10px] font-medium text-text-muted uppercase tracking-wider mt-1">
              Total Tasks
            </span>
          </div>
        )}
      </div>

      {/* Pill Legend */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
        {data.map((item) => (
          <div
            key={item.status}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-surface-subtle border border-border text-[11px] text-text-secondary"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <span>{item.name}</span>
            <span className="font-mono tabular-nums font-medium text-text-primary">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
