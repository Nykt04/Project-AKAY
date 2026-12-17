import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { Info } from '@phosphor-icons/react/dist/csr/Info';
import { Warning } from '@phosphor-icons/react/dist/csr/Warning';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { X } from '@phosphor-icons/react/dist/csr/X';
import { IconButton } from './Button';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export interface ToastProps {
  tone?: ToastTone;
  message: string;
  onDismiss?: () => void;
}

export function Toast({ tone = 'info', message, onDismiss }: ToastProps) {
  const isUrgent = tone === 'danger' || tone === 'warning';
  const icon =
    tone === 'success' ? (
      <CheckCircle size={20} weight="bold" aria-hidden="true" />
    ) : tone === 'warning' ? (
      <Warning size={20} weight="bold" aria-hidden="true" />
    ) : tone === 'danger' ? (
      <WarningCircle size={20} weight="bold" aria-hidden="true" />
    ) : (
      <Info size={20} weight="bold" aria-hidden="true" />
    );

  const prefix =
    tone === 'success' ? 'Success' : tone === 'warning' ? 'Notice' : tone === 'danger' ? 'Error' : 'Info';

  return (
    <div
      role={isUrgent ? 'alert' : 'status'}
      aria-live={isUrgent ? 'assertive' : 'polite'}
      className={['akay-toast', tone !== 'info' ? `akay-toast--${tone}` : ''].filter(Boolean).join(' ')}
    >
      <div className="akay-toast__body">
        {icon}
        <span>
          <span className="akay-sr-only">{prefix}: </span>
          {message}
        </span>
      </div>
      {onDismiss && (
        <IconButton
          variant="ghost"
          label="Dismiss notification"
          icon={<X size={18} weight="bold" />}
          onClick={onDismiss}
        />
      )}
    </div>
  );
}
