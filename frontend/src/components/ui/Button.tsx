import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      ...props
    },
    ref
  ) => {
    const baseClasses =
      'inline-flex items-center justify-center font-medium tracking-[-0.005em] transition-all duration-150 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-500/40 focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none select-none rounded-lg cursor-pointer whitespace-nowrap';

    const variantClasses: Record<ButtonVariant, string> = {
      primary:
        'bg-copper-600 hover:bg-copper-700 text-white border border-copper-700/30 shadow-[0_1px_2px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.22)] hover:shadow-[0_4px_14px_-2px_var(--accent-glow),inset_0_1px_0_rgba(255,255,255,0.25)]',
      secondary:
        'bg-surface border border-border hover:border-border-strong text-text-primary hover:bg-surface-hover shadow-subtle',
      outline:
        'bg-transparent border border-border hover:border-border-strong text-text-primary hover:bg-surface-hover/70',
      ghost:
        'bg-transparent border border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary',
      danger:
        'bg-red-600 hover:bg-red-700 text-white border border-red-700/30 shadow-[0_1px_2px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.18)] hover:shadow-[0_4px_14px_-2px_rgba(220,38,38,0.4)]',
    };

    const sizeClasses: Record<ButtonSize, string> = {
      sm: 'text-xs px-2.5 h-8 gap-1.5',
      md: 'text-[13px] px-3.5 h-9 gap-2',
      lg: 'text-[14px] px-5 h-10 gap-2',
    };

    const spinnerColor =
      variant === 'secondary' || variant === 'ghost' || variant === 'outline'
        ? 'copper'
        : 'white';

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
        {...props}
      >
        {isLoading ? (
          <Spinner size={size === 'lg' ? 'md' : 'sm'} color={spinnerColor} />
        ) : (
          leftIcon && <span className="inline-flex shrink-0 items-center">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && (
          <span className="inline-flex shrink-0 items-center">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
