import React from 'react';

export type GlassButtonVariant =
  | 'primary'
  | 'secondary'
  | 'gold'
  | 'aqua'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'dark-glass';

export type GlassButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GlassButtonVariant;
  size?: GlassButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  rounded?: 'full' | 'xl' | 'lg';
}

const VARIANT_CLASSES: Record<GlassButtonVariant, string> = {
  primary: 'btn-glass-primary',
  secondary: 'btn-glass-secondary',
  gold: 'btn-glass-gold',
  aqua:
    'bg-gradient-to-br from-aqua/90 to-deep-aqua/95 text-space-black font-semibold border border-white/50 shadow-[0_8px_22px_-6px_rgba(0,201,216,0.45),inset_0_1px_0_rgba(255,255,255,0.65)] hover:brightness-105 hover:-translate-y-0.5 active:scale-[0.985]',
  outline:
    'bg-white/60 backdrop-blur-md text-light-primary border border-light-primary/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:bg-light-primary-container/85 hover:border-light-primary active:scale-[0.985]',
  ghost:
    'bg-transparent text-light-on-surface-variant hover:bg-white/75 hover:text-light-primary active:scale-[0.985]',
  danger:
    'bg-error/10 text-error border border-error/35 hover:bg-error hover:text-white active:scale-[0.985]',
  'dark-glass':
    'bg-white/10 text-white border border-white/25 hover:bg-white/20 hover:border-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.985]',
};

const SIZE_CLASSES: Record<GlassButtonSize, string> = {
  xs: 'min-h-[34px] px-3 py-1.5 text-xs',
  sm: 'min-h-[38px] px-4 py-2 text-xs',
  md: 'min-h-[42px] px-5 py-2.5 text-sm',
  lg: 'min-h-[46px] px-6 py-3 text-sm',
  icon: 'min-h-[42px] min-w-[42px] p-2 justify-center',
};

export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  rounded = 'full',
  className = '',
  disabled,
  children,
  type = 'button',
  ...rest
}) => {
  const radiusClass =
    rounded === 'full' ? 'rounded-full' : rounded === 'xl' ? 'rounded-xl' : 'rounded-lg';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-label font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:pointer-events-none select-none ${radiusClass} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      {loading ? (
        <>
          <span
            className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
            aria-hidden="true"
          />
          <span>Processing...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
};
