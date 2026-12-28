import React from 'react';
import { cn } from '../../lib/utils';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange, className }) => {
  return (
    <div
      className={cn(
        'border-b border-border flex items-center gap-1 overflow-x-auto',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              'group relative inline-flex items-center gap-2 py-2.5 px-3 text-[13px] transition-all duration-150 whitespace-nowrap rounded-t-lg focus:outline-none',
              isActive
                ? 'text-text-primary font-semibold'
                : 'text-text-secondary font-medium hover:text-text-primary hover:bg-surface-hover/50'
            )}
          >
            {tab.icon && (
              <span
                className={cn(
                  'shrink-0 transition-colors',
                  isActive
                    ? 'text-copper-600 dark:text-amber-400'
                    : 'text-text-muted group-hover:text-text-secondary'
                )}
              >
                {tab.icon}
              </span>
            )}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  'ml-0.5 text-[10.5px] px-1.5 py-0.5 rounded-full font-mono tabular-nums leading-none transition-colors',
                  isActive
                    ? 'bg-copper-50 text-copper-800 border border-copper-500/20 dark:text-amber-300'
                    : 'bg-surface-subtle text-text-muted border border-border group-hover:text-text-secondary'
                )}
              >
                {tab.count}
              </span>
            )}
            {isActive && (
              <span
                className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-copper-600 shadow-[0_0_8px_var(--accent-glow)]"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
