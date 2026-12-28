import React from 'react';
import { cn } from '../../lib/utils';
import { Button, ButtonProps } from './Button';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  heading: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    leftIcon?: React.ReactNode;
    variant?: ButtonProps['variant'];
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  heading,
  description,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'w-full py-12 px-6 flex flex-col items-center justify-center text-center border border-dashed border-border-strong rounded-xl bg-surface-subtle/40',
        className
      )}
    >
      <div className="w-11 h-11 rounded-lg bg-surface border border-border shadow-subtle flex items-center justify-center text-text-muted mb-3">
        {icon || <Inbox className="w-5 h-5 text-text-muted" />}
      </div>
      <h4 className="text-sm font-semibold text-text-primary tracking-tight">{heading}</h4>
      {description && (
        <p className="text-xs text-text-secondary max-w-sm mt-1 leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-4">
          <Button
            size="sm"
            variant={action.variant || 'primary'}
            onClick={action.onClick}
            leftIcon={action.leftIcon}
          >
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
};
