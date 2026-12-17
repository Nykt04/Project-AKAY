import type { ReactNode } from 'react';
import { ArrowBendUpLeft } from '@phosphor-icons/react/dist/csr/ArrowBendUpLeft';
import { ArrowBendUpRight } from '@phosphor-icons/react/dist/csr/ArrowBendUpRight';
import { ArrowUp } from '@phosphor-icons/react/dist/csr/ArrowUp';
import { ArrowUpLeft } from '@phosphor-icons/react/dist/csr/ArrowUpLeft';
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { ArrowUUpLeft } from '@phosphor-icons/react/dist/csr/ArrowUUpLeft';
import { Elevator } from '@phosphor-icons/react/dist/csr/Elevator';
import { FlagCheckered } from '@phosphor-icons/react/dist/csr/FlagCheckered';
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin';
import { Stairs } from '@phosphor-icons/react/dist/csr/Stairs';
import { TrendUp } from '@phosphor-icons/react/dist/csr/TrendUp';
import type { RouteStep, StepAction } from '../../routing/index';

export interface StepListProps {
  steps: readonly RouteStep[];
  activeIndex?: number;
  onSelectStep?: (index: number, step: RouteStep) => void;
  label?: string;
}

function actionIcon(action: StepAction): ReactNode {
  switch (action) {
    case 'start':
      return <MapPin size={18} weight="bold" />;
    case 'left':
      return <ArrowBendUpLeft size={18} weight="bold" />;
    case 'right':
      return <ArrowBendUpRight size={18} weight="bold" />;
    case 'slight-left':
      return <ArrowUpLeft size={18} weight="bold" />;
    case 'slight-right':
      return <ArrowUpRight size={18} weight="bold" />;
    case 'u-turn':
      return <ArrowUUpLeft size={18} weight="bold" />;
    case 'elevator':
      return <Elevator size={18} weight="bold" />;
    case 'stairs':
      return <Stairs size={18} weight="bold" />;
    case 'ramp':
      return <TrendUp size={18} weight="bold" />;
    case 'arrive':
      return <FlagCheckered size={18} weight="bold" />;
    case 'straight':
    default:
      return <ArrowUp size={18} weight="bold" />;
  }
}

export function StepList({
  steps,
  activeIndex = -1,
  onSelectStep,
  label = 'Turn-by-turn directions',
}: StepListProps) {
  if (steps.length === 0) {
    return (
      <p className="akay-card__subtitle" role="status">
        Select a start and destination to generate step-by-step directions.
      </p>
    );
  }

  return (
    <ol className="akay-steps" aria-label={label}>
      {steps.map((step, index) => {
        const active = index === activeIndex;
        const floorText =
          step.toFloor !== undefined && step.toFloor !== step.floor
            ? `Floor ${step.floor + 1} to Floor ${step.toFloor + 1}`
            : `Floor ${step.floor + 1}`;
        const distText = step.distance > 0 ? `${step.distance} m` : null;

        return (
          <li key={`${index}-${step.action}-${step.nodeIds.join('-')}`}>
            <button
              type="button"
              className={['akay-step', active ? 'akay-step--active' : ''].filter(Boolean).join(' ')}
              aria-current={active ? 'step' : undefined}
              onClick={() => onSelectStep?.(index, step)}
            >
              <span className="akay-step__icon" aria-hidden="true">
                {actionIcon(step.action)}
              </span>
              <span className="akay-step__body">
                <span className="akay-step__text">
                  {active ? 'Current · ' : ''}
                  {step.instruction}
                </span>
                <span className="akay-step__meta akay-tabular">
                  {[step.building, floorText, distText].filter(Boolean).join(' · ')}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
