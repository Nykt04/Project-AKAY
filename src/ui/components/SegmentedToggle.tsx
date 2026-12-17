import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Check } from '@phosphor-icons/react/dist/csr/Check';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface SegmentedToggleProps<T extends string> {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  fullWidth?: boolean;
}

/**
 * Accessible radio-group segmented toggle with WAI-ARIA roving tabindex:
 * inset track with raised accent-filled selected segment + checkmark icon.
 */
export function SegmentedToggle<T extends string>({
  label,
  options,
  value,
  onChange,
  fullWidth = false,
}: SegmentedToggleProps<T>) {
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const enabledOptions = options.filter(o => !o.disabled);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentValue: T) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const idx = enabledOptions.findIndex(o => o.value === currentValue);
    if (idx < 0 || enabledOptions.length < 2) return;
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const next = enabledOptions[(idx + delta + enabledOptions.length) % enabledOptions.length];
    onChange(next.value);
    buttonRefs.current[next.value]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={['akay-segmented', fullWidth ? 'akay-segmented--full' : ''].filter(Boolean).join(' ')}
    >
      {options.map(opt => {
        const selected = opt.value === value;
        const focusable = selected || (!options.some(o => o.value === value && !o.disabled) && enabledOptions[0]?.value === opt.value);
        return (
          <button
            key={opt.value}
            ref={el => {
              buttonRefs.current[opt.value] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={opt.disabled ? -1 : focusable ? 0 : -1}
            disabled={opt.disabled}
            className="akay-segmented__option"
            onClick={() => !opt.disabled && onChange(opt.value)}
            onKeyDown={e => handleKeyDown(e, opt.value)}
          >
            {selected ? (
              <Check size={18} weight="bold" aria-hidden="true" />
            ) : (
              opt.icon && <span aria-hidden="true">{opt.icon}</span>
            )}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
