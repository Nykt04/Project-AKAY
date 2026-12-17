import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  surface?: 'raised' | 'inset';
  elevation?: 'md' | 'lg';
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function Card({
  surface = 'raised',
  elevation = 'md',
  title,
  subtitle,
  headerAction,
  className = '',
  children,
  ...rest
}: CardProps) {
  const classes = [
    'akay-card',
    surface === 'inset' ? 'akay-card--inset' : '',
    elevation === 'lg' ? 'akay-card--lg' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...rest}>
      {(title || subtitle || headerAction) && (
        <div className="akay-card__header">
          <div>
            {title && <h3 className="akay-card__title">{title}</h3>}
            {subtitle && <p className="akay-card__subtitle">{subtitle}</p>}
          </div>
          {headerAction}
        </div>
      )}
      {children}
    </div>
  );
}
