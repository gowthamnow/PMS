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
      'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-500/40 disabled:opacity-50 disabled:pointer-events-none select-none rounded-md cursor-pointer';

    const variantClasses: Record<ButtonVariant, string> = {
      primary:
        'bg-copper-600 hover:bg-copper-700 text-white shadow-subtle border border-transparent',
      secondary:
        'bg-surface border border-border text-text-primary hover:bg-surface-hover shadow-subtle',
      outline:
        'bg-transparent border border-border text-text-primary hover:bg-surface-hover',
      ghost:
        'bg-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary',
      danger:
        'bg-red-600 hover:bg-red-700 text-white shadow-subtle border border-transparent',
    };

    const sizeClasses: Record<ButtonSize, string> = {
      sm: 'text-xs px-2.5 h-8 gap-1.5',
      md: 'text-[13px] px-3.5 h-9 gap-2',
      lg: 'text-sm px-4.5 h-10 gap-2',
    };

    const spinnerColor = variant === 'secondary' || variant === 'ghost' || variant === 'outline' ? 'copper' : 'white';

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
