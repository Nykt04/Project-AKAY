import { useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { X } from '@phosphor-icons/react/dist/csr/X';
import { IconButton } from './Button';

export interface SearchOption {
  id: string;
  label: string;
  meta?: string;
}

export interface SearchInputProps {
  label: string;
  placeholder?: string;
  options: readonly SearchOption[];
  value: string;
  selectedId?: string | null;
  onChange: (value: string) => void;
  onSelect: (option: SearchOption) => void;
  onClear?: () => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  id?: string;
}

/**
 * Accessible ARIA 1.2 combobox search input with inset neumorphic well,
 * keyboard navigation (ArrowUp/Down/Enter/Escape), and flat option rows (no nested buttons).
 */
export function SearchInput({
  label,
  placeholder = 'Search rooms, ramps, elevators…',
  options,
  value,
  selectedId,
  onChange,
  onSelect,
  onClear,
  error,
  hint,
  disabled = false,
  id,
}: SearchInputProps) {
  const autoId = useId();
  const inputId = id ?? `akay-search-${autoId}`;
  const listboxId = `${inputId}-listbox`;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const suppressBlurRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (!open) {
      suppressBlurRef.current = false;
      setIsFiltering(false);
      return;
    }
    const onOutsidePointerDown = (ev: globalThis.PointerEvent | globalThis.MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        suppressBlurRef.current = false;
        setOpen(false);
      }
    };
    const onPointerEnd = () => {
      if (!suppressBlurRef.current) return;
      suppressBlurRef.current = false;
      // Keep input focused after scrollbar drag so Escape, Arrow keys, and Tab keep working.
      if (openRef.current && document.activeElement !== inputRef.current) {
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', onOutsidePointerDown);
    document.addEventListener('mousedown', onOutsidePointerDown);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('mouseup', onPointerEnd);
    return () => {
      document.removeEventListener('pointerdown', onOutsidePointerDown);
      document.removeEventListener('mousedown', onOutsidePointerDown);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('mouseup', onPointerEnd);
    };
  }, [open]);

  const handleContainerBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (suppressBlurRef.current) return;
    if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
      setOpen(false);
    }
  };

  const filtered = useMemo(() => {
    const q = isFiltering ? value.trim().toLowerCase() : '';
    if (!q) return options;
    return options.filter(
      o => o.label.toLowerCase().includes(q) || (o.meta?.toLowerCase().includes(q) ?? false),
    );
  }, [options, value, isFiltering]);

  const safeIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : -1;
  const activeOptionId = open && safeIndex >= 0 ? `${listboxId}-opt-${filtered[safeIndex].id}` : undefined;

  useEffect(() => {
    if (!open || !activeOptionId) return;
    document.getElementById(activeOptionId)?.scrollIntoView({ block: 'nearest' });
  }, [open, activeOptionId]);

  const commit = (option: SearchOption) => {
    suppressBlurRef.current = false;
    onSelect(option);
    setOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else if (filtered.length > 0) {
        setActiveIndex(i => (i + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(Math.max(0, filtered.length - 1));
      } else if (filtered.length > 0) {
        setActiveIndex(i => (i - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter' && open && safeIndex >= 0) {
      e.preventDefault();
      commit(filtered[safeIndex]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  const controlClass = [
    'akay-field__control',
    error ? 'akay-field__control--error' : '',
    disabled ? 'akay-field__control--disabled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div ref={containerRef} className="akay-field" onBlur={handleContainerBlur}>
      <label className="akay-field__label" htmlFor={inputId}>
        <span>{label}</span>
      </label>

      <div className={controlClass}>
        <MagnifyingGlass size={20} weight="bold" aria-hidden="true" />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          className="akay-field__input"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onFocus={() => !disabled && setOpen(true)}
          onChange={e => {
            setIsFiltering(true);
            onChange(e.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
        {value && !disabled && (
          <IconButton
            variant="ghost"
            label={`Clear ${label}`}
            icon={<X size={18} weight="bold" />}
            onClick={() => {
              setIsFiltering(true);
              onChange('');
              onClear?.();
              inputRef.current?.focus();
            }}
          />
        )}
      </div>

      {open && !disabled && (
        <ul
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-label={`${label} suggestions`}
          className="akay-listbox"
          onMouseDown={() => {
            suppressBlurRef.current = true;
          }}
          onPointerDown={() => {
            suppressBlurRef.current = true;
          }}
        >
          {filtered.length === 0 ? (
            <li className="akay-listbox__empty" role="status">
              No matching locations. Try a room, floor, or entrance name.
            </li>
          ) : (
            filtered.map((opt, idx) => {
              const isSelected = selectedId === opt.id;
              const isActive = idx === safeIndex;
              return (
                <li
                  key={opt.id}
                  id={`${listboxId}-opt-${opt.id}`}
                  role="option"
                  aria-selected={isSelected}
                  className={[
                    'akay-listbox__option',
                    isActive ? 'akay-listbox__option--active' : '',
                    isSelected ? 'akay-listbox__option--selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onMouseDown={e => {
                    e.preventDefault();
                    commit(opt);
                  }}
                >
                  <div>
                    <div>{opt.label}</div>
                    {opt.meta && <div className="akay-listbox__meta">{opt.meta}</div>}
                  </div>
                  {isSelected && <Check size={18} weight="bold" aria-hidden="true" />}
                </li>
              );
            })
          )}
        </ul>
      )}

      {error && (
        <p id={errorId} className="akay-field__error" role="alert">
          <WarningCircle size={18} weight="bold" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="akay-field__hint">
          {hint}
        </p>
      )}
    </div>
  );
}
