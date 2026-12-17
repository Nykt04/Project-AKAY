import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin';

export interface FloorSwitcherItem {
  id: number;
  short: string;
  name: string;
  hasRoute?: boolean;
  disabled?: boolean;
}

export interface FloorSwitcherProps {
  floors: readonly FloorSwitcherItem[];
  activeFloorId: number;
  onChange: (floorId: number) => void;
  orientation?: 'horizontal' | 'vertical';
  label?: string;
}

export function FloorSwitcher({
  floors,
  activeFloorId,
  onChange,
  orientation = 'horizontal',
  label = 'Select building floor',
}: FloorSwitcherProps) {
  return (
    <nav
      aria-label={label}
      className={[
        'akay-floor-switcher',
        orientation === 'vertical' ? 'akay-floor-switcher--vertical' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {floors.map(floor => {
        const active = floor.id === activeFloorId;
        return (
          <button
            key={floor.id}
            type="button"
            className="akay-floor-btn akay-tabular"
            aria-current={active ? 'true' : undefined}
            aria-label={`${floor.name}${floor.hasRoute ? ', on active route' : ''}${floor.disabled ? ', unavailable' : ''}`}
            disabled={floor.disabled}
            onClick={() => !floor.disabled && onChange(floor.id)}
          >
            {active && <Check size={16} weight="bold" aria-hidden="true" />}
            <span>{floor.short}</span>
            {floor.hasRoute && !active && (
              <span className="akay-floor-btn__badge" aria-hidden="true" title="On route">
                <MapPin size={14} weight="fill" />
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
