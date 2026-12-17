import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin';
import { Prohibit } from '@phosphor-icons/react/dist/csr/Prohibit';
import { Stairs } from '@phosphor-icons/react/dist/csr/Stairs';
import { Wheelchair } from '@phosphor-icons/react/dist/csr/Wheelchair';

export interface LegendProps {
  showClosed?: boolean;
  showActiveStep?: boolean;
  className?: string;
}

/**
 * Map route legend using FLAT, high-contrast, non-neumorphic SVG line encodings:
 * - Step-free (BP 344): solid stroke + Wheelchair icon + text
 * - Shortest: dashed stroke + Stairs icon + text
 * Never relies on color alone.
 */
export function Legend({ showClosed = true, showActiveStep = true, className = '' }: LegendProps) {
  return (
    <div
      role="region"
      aria-label="Map route legend"
      className={['akay-legend', className].filter(Boolean).join(' ')}
    >
      <div className="akay-legend__item">
        <span className="akay-legend__sample" aria-hidden="true">
          <svg width="34" height="10" viewBox="0 0 34 10">
            <line x1="2" y1="5" x2="32" y2="5" stroke="var(--route-stepfree)" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </span>
        <Wheelchair size={18} weight="bold" aria-hidden="true" />
        <span>Step-free (BP 344 · solid)</span>
      </div>

      <div className="akay-legend__item">
        <span className="akay-legend__sample" aria-hidden="true">
          <svg width="34" height="10" viewBox="0 0 34 10">
            <line
              x1="2"
              y1="5"
              x2="32"
              y2="5"
              stroke="var(--route-shortest)"
              strokeWidth="4"
              strokeDasharray="7 5"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <Stairs size={18} weight="bold" aria-hidden="true" />
        <span>Shortest (dashed)</span>
      </div>

      {showActiveStep && (
        <div className="akay-legend__item">
          <span className="akay-legend__sample" aria-hidden="true">
            <svg width="34" height="10" viewBox="0 0 34 10">
              <line x1="2" y1="5" x2="32" y2="5" stroke="var(--route-focus)" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
          <MapPin size={18} weight="bold" aria-hidden="true" />
          <span>Active step</span>
        </div>
      )}

      {showClosed && (
        <div className="akay-legend__item">
          <span className="akay-legend__sample" aria-hidden="true">
            <svg width="34" height="10" viewBox="0 0 34 10">
              <line
                x1="2"
                y1="5"
                x2="32"
                y2="5"
                stroke="var(--route-closed)"
                strokeWidth="3.5"
                strokeDasharray="2 5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <Prohibit size={18} weight="bold" aria-hidden="true" />
          <span>Closed passage</span>
        </div>
      )}
    </div>
  );
}
