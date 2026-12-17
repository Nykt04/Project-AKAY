import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from '@phosphor-icons/react/dist/csr/X';
import { IconButton } from './Button';

export interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Native modal <dialog> with Escape dismissal and guaranteed focus return
 * to the previously focused trigger element upon close.
 */
export function Dialog({ open, title, onClose, actions, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open) {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!el.open) {
        if (typeof el.showModal === 'function') {
          el.showModal();
        } else {
          el.setAttribute('open', '');
        }
      }
    } else if (el.open) {
      el.close();
      openerRef.current?.focus();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="akay-dialog"
      aria-labelledby={titleId}
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        openerRef.current?.focus();
      }}
    >
      <div className="akay-dialog__inner">
        <div className="akay-dialog__header">
          <h2 id={titleId} className="akay-dialog__title">
            {title}
          </h2>
          <IconButton
            label={`Close ${title}`}
            icon={<X size={20} weight="bold" />}
            onClick={onClose}
          />
        </div>
        <div>{children}</div>
        {actions && <div className="akay-dialog__actions">{actions}</div>}
      </div>
    </dialog>
  );
}
