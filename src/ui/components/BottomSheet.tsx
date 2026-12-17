import { useRef, type PointerEvent, type ReactNode } from 'react';
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { CaretUp } from '@phosphor-icons/react/dist/csr/CaretUp';
import { Equals } from '@phosphor-icons/react/dist/csr/Equals';
import { Button } from './Button';

export type SheetDetent = 'collapsed' | 'half' | 'full';

export interface BottomSheetProps {
  title: string;
  detent: SheetDetent;
  onDetentChange: (detent: SheetDetent) => void;
  children: ReactNode;
  className?: string;
}

const DETENTS: readonly SheetDetent[] = ['collapsed', 'half', 'full'];

/**
 * Accessible 3-detent BottomSheet (collapsed / half / full):
 * Supports pointer drag on the handle AND explicit 44x44px detent buttons
 * so keyboard and motor-impaired users never rely on drag gestures alone.
 */
export function BottomSheet({
  title,
  detent,
  onDetentChange,
  children,
  className = '',
}: BottomSheetProps) {
  const dragStartY = useRef<number | null>(null);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // Never steal pointer capture from interactive buttons inside the sheet header.
    if ((e.target as HTMLElement | null)?.closest('button, a, input, select, textarea')) return;
    dragStartY.current = e.clientY;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const deltaY = e.clientY - dragStartY.current;
    dragStartY.current = null;
    if (Math.abs(deltaY) < 28) return;
    const idx = DETENTS.indexOf(detent);
    const nextIdx = deltaY < 0 ? Math.min(DETENTS.length - 1, idx + 1) : Math.max(0, idx - 1);
    onDetentChange(DETENTS[nextIdx]);
  };

  return (
    <section
      aria-label={title}
      className={['akay-sheet', `akay-sheet--${detent}`, className].filter(Boolean).join(' ')}
    >
      <div className="akay-sheet__header">
        <div
          className="akay-sheet__drag-zone"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          aria-hidden="true"
        >
          <div className="akay-sheet__handle-bar" />
        </div>
        <div className="akay-sheet__bar">
          <h2 className="akay-sheet__title">{title}</h2>
          <div className="akay-sheet__detents" role="group" aria-label="Sheet height">
            <Button
              pressed={detent === 'collapsed'}
              icon={<CaretDown size={16} weight="bold" />}
              onClick={() => onDetentChange('collapsed')}
            >
              Min
            </Button>
            <Button
              pressed={detent === 'half'}
              icon={<Equals size={16} weight="bold" />}
              onClick={() => onDetentChange('half')}
            >
              Half
            </Button>
            <Button
              pressed={detent === 'full'}
              icon={<CaretUp size={16} weight="bold" />}
              onClick={() => onDetentChange('full')}
            >
              Full
            </Button>
          </div>
        </div>
      </div>

      {detent !== 'collapsed' && <div className="akay-sheet__content">{children}</div>}
    </section>
  );
}
