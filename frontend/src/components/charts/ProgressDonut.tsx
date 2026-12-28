import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { TaskStatus } from '../../types';
import { STATUS_LABELS } from '../../lib/constants';

const STATUS_CHART_COLORS: Record<TaskStatus, string> = {
  TODO: '#64748B',
  IN_PROGRESS: '#2563EB',
  IN_REVIEW: '#7C3AED',
  BLOCKED: '#DC2626',
  DONE: '#16A34A',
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
      <div className="bg-surface border border-border shadow-elevated rounded-lg px-2.5 py-1.5 text-xs">
        <p className="font-medium text-text-primary flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full inline-block shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <span>{item.name}</span>
          <span className="font-mono tabular-nums font-semibold text-text-primary ml-1">
            {item.value}
          </span>
          <span className="font-mono tabular-nums text-text-muted">({pct}%)</span>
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
      <div className="w-full h-[180px] relative">
        {total === 0 ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-text-muted">
            No task data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={54}
                outerRadius={76}
                paddingAngle={chartData.length > 1 ? 3 : 0}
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
            <span className="text-2xl font-semibold font-mono tabular-nums text-text-primary leading-none">
              {total}
            </span>
            <span className="text-[10px] font-medium text-text-muted uppercase tracking-wider mt-1">
              Tasks
            </span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-3 text-[11px] text-text-secondary">
        {data.map((item) => (
          <div key={item.status} className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <span>{item.name}</span>
            <span className="font-mono tabular-nums text-text-muted">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
