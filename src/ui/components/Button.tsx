import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { CircleNotch } from '@phosphor-icons/react/dist/csr/CircleNotch';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'danger' | 'ghost';
  pressed?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
}

/** Accessible Neumorphism button: raised at rest, inset + checkmark + accent border when pressed. */
export function Button({
  variant = 'default',
  pressed,
  loading = false,
  fullWidth = false,
  icon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const classes = [
    'akay-btn',
    variant !== 'default' ? `akay-btn--${variant}` : '',
    fullWidth ? 'akay-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-pressed={pressed}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <CircleNotch size={18} weight="bold" aria-hidden="true" />
      ) : pressed ? (
        <Check size={18} weight="bold" aria-hidden="true" />
      ) : (
        icon && <span aria-hidden="true">{icon}</span>
      )}
      <span>{loading ? 'Loading…' : children}</span>
      {pressed && <span className="akay-sr-only"> (selected)</span>}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string;
  icon: ReactNode;
  variant?: 'default' | 'primary' | 'danger' | 'ghost';
  pressed?: boolean;
  round?: boolean;
}

/** Minimum 44x44px accessible icon button requiring an explicit `label` for screen readers. */
export function IconButton({
  label,
  icon,
  variant = 'default',
  pressed,
  round = false,
  className = '',
  type = 'button',
  ...rest
}: IconButtonProps) {
  const classes = [
    'akay-btn',
    'akay-icon-btn',
    variant !== 'default' ? `akay-btn--${variant}` : '',
    round ? 'akay-icon-btn--round' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      {...rest}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
