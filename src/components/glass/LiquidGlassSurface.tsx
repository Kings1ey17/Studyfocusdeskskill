import React from 'react';
import { cn } from '../../lib/cn';

export type GlassVariant = 'clear' | 'frosted' | 'sidebar' | 'elevated';

export interface LiquidGlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant;
  refractionEdge?: boolean;
  refractionLens?: boolean;
  interactive?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<GlassVariant, string> = {
  clear: 'lg-clear',
  frosted: 'lg-frosted',
  sidebar: 'lg-sidebar',
  elevated: 'lg-elevated',
};

export const LiquidGlassSurface = React.forwardRef<HTMLDivElement, LiquidGlassSurfaceProps>(
  function LiquidGlassSurface(
    {
      variant = 'frosted',
      refractionEdge = true,
      refractionLens = false,
      interactive = false,
      className,
      children,
      ...rest
    },
    ref
  ) {
    return (
      <div
        ref={ref}
        className={cn(
          'lg-surface',
          variantClasses[variant],
          refractionEdge && 'lg-refract-edge',
          refractionLens && 'lg-refract-lens',
          interactive && 'lg-interactive',
          className
        )}
        {...rest}
      >
        {children}
      </div>
    );
  }
);

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'accent' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'icon';
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  function GlassButton(
    { variant = 'default', size = 'md', className, type = 'button', children, ...rest },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-[transform,opacity,background-color,border-color] duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
          size === 'sm' && 'h-8 px-3 text-xs',
          size === 'md' && 'h-9 px-4 text-sm',
          size === 'icon' && 'size-9 p-0',
          variant === 'default' &&
            'border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text)] hover:bg-[var(--glass-surface-hover)]',
          variant === 'accent' &&
            'border border-white/25 bg-[var(--scene-accent)] text-[#0d1015] font-semibold shadow-sm hover:brightness-105',
          variant === 'ghost' &&
            'border border-transparent bg-transparent text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]',
          variant === 'danger' &&
            'border border-rose-400/35 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30',
          className
        )}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

export function GlassPill({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--glass-text-secondary)]',
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
