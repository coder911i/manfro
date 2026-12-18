import React from 'react';

interface BaseFieldProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  dark?: boolean;
  containerClassName?: string;
}

export interface GlassInputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    BaseFieldProps {
  leadingIcon?: string;
}

export const GlassInput: React.FC<GlassInputProps> = ({
  label,
  helperText,
  errorText,
  dark = false,
  leadingIcon,
  containerClassName = '',
  className = '',
  ...rest
}) => {
  return (
    <label className={`flex flex-col gap-1.5 min-w-0 ${containerClassName}`}>
      {label && (
        <span
          className={`font-label text-label-sm ${
            dark ? 'text-dark-on-surface-variant' : 'text-light-on-surface'
          }`}
        >
          {label}
        </span>
      )}
      <div className="relative min-w-0">
        {leadingIcon && (
          <span
            className={`material-symbols-outlined text-title-md absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
              dark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
            }`}
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        )}
        <input
          className={`${dark ? 'glass-input-dark' : 'glass-input'} ${
            leadingIcon ? 'pl-10 pr-3.5' : 'px-3.5'
          } py-2 font-body text-body-md ${errorText ? 'border-error focus:border-error' : ''} ${className}`}
          {...rest}
        />
      </div>
      {errorText && <span className="font-body text-xs text-error">{errorText}</span>}
      {!errorText && helperText && (
        <span
          className={`font-body text-xs ${
            dark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
          }`}
        >
          {helperText}
        </span>
      )}
    </label>
  );
};

export interface GlassSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    BaseFieldProps {}

export const GlassSelect: React.FC<GlassSelectProps> = ({
  label,
  helperText,
  errorText,
  dark = false,
  containerClassName = '',
  className = '',
  children,
  ...rest
}) => {
  return (
    <label className={`flex flex-col gap-1.5 min-w-0 ${containerClassName}`}>
      {label && (
        <span
          className={`font-label text-label-sm ${
            dark ? 'text-dark-on-surface-variant' : 'text-light-on-surface'
          }`}
        >
          {label}
        </span>
      )}
      <select
        className={`${dark ? 'glass-input-dark' : 'glass-input'} px-3.5 py-2 font-body text-body-md ${
          errorText ? 'border-error' : ''
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
      {errorText && <span className="font-body text-xs text-error">{errorText}</span>}
      {!errorText && helperText && (
        <span
          className={`font-body text-xs ${
            dark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
          }`}
        >
          {helperText}
        </span>
      )}
    </label>
  );
};

export interface GlassTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export const GlassTextarea: React.FC<GlassTextareaProps> = ({
  label,
  helperText,
  errorText,
  dark = false,
  containerClassName = '',
  className = '',
  ...rest
}) => {
  return (
    <label className={`flex flex-col gap-1.5 min-w-0 ${containerClassName}`}>
      {label && (
        <span
          className={`font-label text-label-sm ${
            dark ? 'text-dark-on-surface-variant' : 'text-light-on-surface'
          }`}
        >
          {label}
        </span>
      )}
      <textarea
        className={`${dark ? 'glass-input-dark' : 'glass-input'} px-3.5 py-2.5 font-body text-body-md min-h-[88px] ${
          errorText ? 'border-error' : ''
        } ${className}`}
        {...rest}
      />
      {errorText && <span className="font-body text-xs text-error">{errorText}</span>}
      {!errorText && helperText && (
        <span
          className={`font-body text-xs ${
            dark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
          }`}
        >
          {helperText}
        </span>
      )}
    </label>
  );
};
