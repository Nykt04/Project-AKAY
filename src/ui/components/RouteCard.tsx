import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Stairs } from '@phosphor-icons/react/dist/csr/Stairs';
import { Warning } from '@phosphor-icons/react/dist/csr/Warning';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { Wheelchair } from '@phosphor-icons/react/dist/csr/Wheelchair';
import type { RouteFinderResult } from '../../routing/index';

export interface RouteCardProps {
  mode: 'step-free' | 'shortest';
  result: RouteFinderResult;
  selected: boolean;
  onSelect: () => void;
  title?: string;
}

function formatEta(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 60) return `${seconds} sec`;
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

function formatDist(meters: number | null): string {
  if (meters === null) return 'Unavailable';
  const rounded = Math.round(meters * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded} m` : `${rounded.toFixed(1)} m`;
}

/**
 * Route comparison card pairing Neumorphic raised/inset selection states with
 * a FLAT high-contrast line swatch (solid step-free vs. dashed shortest),
 * explicit "Selected" checkmark badge, and plain-language avoided-barriers copy.
 */
export function RouteCard({ mode, result, selected, onSelect, title }: RouteCardProps) {
  const isStepFree = mode === 'step-free';
  const available = result.status === 'found';
  const label = title ?? (isStepFree ? 'Step-free (BP 344)' : 'Shortest route');

  const classes = [
    'akay-route-card',
    selected && available ? 'akay-route-card--selected' : '',
    !available ? 'akay-route-card--unavailable' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const summary = !available
    ? result.reason ?? 'No route available between these locations.'
    : isStepFree
      ? result.avoidedFeatures.length > 0
        ? `Avoids ${result.avoidedFeatures.join(', ')}.`
        : 'Already matches the shortest path with zero barriers.'
      : result.steps.some(s => s.action === 'stairs')
        ? 'Includes stairs or steps for minimum distance.'
        : 'Step-free level path.';

  return (
    <button
      type="button"
      className={classes}
      aria-pressed={selected && available}
      disabled={!available}
      onClick={() => available && onSelect()}
    >
      <div className="akay-route-card__top">
        <span className="akay-route-card__mode">
          <span className="akay-route-card__swatch" aria-hidden="true">
            <svg width="28" height="10" viewBox="0 0 28 10">
              <line
                x1="2"
                y1="5"
                x2="26"
                y2="5"
                stroke={isStepFree ? 'var(--route-stepfree)' : 'var(--route-shortest)'}
                strokeWidth="4"
                strokeDasharray={isStepFree ? undefined : '6 4'}
                strokeLinecap="round"
              />
            </svg>
          </span>
          {isStepFree ? (
            <Wheelchair size={20} weight="bold" aria-hidden="true" />
          ) : (
            <Stairs size={20} weight="bold" aria-hidden="true" />
          )}
          <span>{label}</span>
        </span>

        {!available ? (
          <span className="akay-route-card__status akay-route-card__status--danger">
            <WarningCircle size={16} weight="bold" aria-hidden="true" />
            <span>Unavailable</span>
          </span>
        ) : selected ? (
          <span className="akay-route-card__status">
            <Check size={16} weight="bold" aria-hidden="true" />
            <span>Selected</span>
          </span>
        ) : null}
      </div>

      {available && (
        <div className="akay-route-card__metrics akay-tabular">
          <span className="akay-route-card__distance">{formatDist(result.distance)}</span>
          <span className="akay-route-card__meta">~{formatEta(result.estimatedTime)}</span>
          <span className="akay-route-card__meta">
            {result.metrics.turnCount} {result.metrics.turnCount === 1 ? 'turn' : 'turns'}
          </span>
        </div>
      )}

      <p className="akay-route-card__summary">{summary}</p>

      {available && result.advisories.length > 0 && (
        <div className="akay-route-card__advisory" role="note">
          <Warning size={18} weight="bold" aria-hidden="true" />
          <span>{result.advisories[0]}</span>
        </div>
      )}
    </button>
  );
}
