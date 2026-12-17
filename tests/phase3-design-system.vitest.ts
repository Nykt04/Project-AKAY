import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { THEME_PALETTES, computeContrastAudit, type AkayTheme, type ThemePalette } from '../src/ui/themes/palette';
import { resolveAkayTheme } from '../src/ui/themes/themeController';
import {
  BottomSheet,
  Button,
  Card,
  Dialog,
  FloorSwitcher,
  IconButton,
  Legend,
  RouteCard,
  SearchInput,
  SegmentedToggle,
  StepList,
  Toast,
} from '../src/ui/components/index';
import { adaptLegacyGraph } from '../src/data/index';
import { routeFinder } from '../src/routing/index';
import { floors as civicFloors, hotel } from '../src/environments/hotel';
import { METERS_PER_PIXEL } from '../src/environments/civicPlan';

const TOKEN_CSS_MAP: Record<keyof ThemePalette, string> = {
  bg: '--bg',
  surface: '--surface',
  surfaceInset: '--surface-inset',
  text: '--text',
  textMuted: '--text-muted',
  accent: '--accent',
  accentContrast: '--accent-contrast',
  shadowLight: '--shadow-light',
  shadowDark: '--shadow-dark',
  borderInteractive: '--border-interactive',
  borderSubtle: '--border-subtle',
  focusRing: '--focus-ring',
  danger: '--danger',
  dangerContrast: '--danger-contrast',
  dangerBg: '--danger-bg',
  warning: '--warning',
  warningContrast: '--warning-contrast',
  warningBg: '--warning-bg',
  disabledBg: '--disabled-bg',
  disabledText: '--disabled-text',
  routeStepFree: '--route-stepfree',
  routeShortest: '--route-shortest',
  routeHalo: '--route-halo',
  routeFocus: '--route-focus',
  routeClosed: '--route-closed',
};

describe('Phase 3: Accessible Neumorphism Design System', () => {
  it('passes all 69 WCAG 2.1 contrast checks across Light, Dark, and High-Contrast themes', () => {
    const audit = computeContrastAudit(['light', 'dark', 'high-contrast']);
    expect(audit).toHaveLength(69);
    const failed = audit.filter(row => !row.pass);
    expect(failed).toEqual([]);
  });

  it('keeps tokens.css hex values 100% synced with palette.ts and enforces high-contrast + motion rules', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/themes/tokens.css'), 'utf8');

    const extractBlock = (selector: string) => {
      const idx = css.indexOf(selector);
      expect(idx, `Missing selector ${selector}`).toBeGreaterThanOrEqual(0);
      const open = css.indexOf('{', idx);
      const close = css.indexOf('}', open);
      return css.slice(open, close + 1);
    };

    const blocks: Record<AkayTheme, string> = {
      light: extractBlock("[data-akay-theme='light']"),
      dark: extractBlock("[data-akay-theme='dark']"),
      'high-contrast': extractBlock("[data-akay-theme='high-contrast']"),
    };

    for (const theme of ['light', 'dark', 'high-contrast'] as const) {
      const palette = THEME_PALETTES[theme];
      for (const [key, cssVar] of Object.entries(TOKEN_CSS_MAP) as [keyof ThemePalette, string][]) {
        const expected = `${cssVar}: ${palette[key]};`;
        expect(blocks[theme], `[${theme}] missing ${expected}`).toContain(expected);
      }
    }

    // High-contrast removes soft shadows and sets 2px interactive border.
    expect(blocks['high-contrast']).toContain('--shadow-raised-md: none;');
    expect(blocks['high-contrast']).toContain('--shadow-inset-md: none;');
    expect(blocks['high-contrast']).toContain('--border-width-interactive: 2px;');

    // Touch targets, focus ring, type floor, and reduced motion rules present.
    expect(css).toContain('--touch-min: 44px;');
    expect(css).toContain('--touch-gap: 8px;');
    expect(css).toContain('--focus-width: 3px;');
    expect(css).toContain('--text-base: 1rem;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('resolves theme preferences respecting stored choice, prefers-contrast, and prefers-color-scheme', () => {
    expect(resolveAkayTheme('dark', false, false)).toBe('dark');
    expect(resolveAkayTheme('high-contrast', true, false)).toBe('high-contrast');
    expect(resolveAkayTheme(null, false, true)).toBe('high-contrast');
    expect(resolveAkayTheme(null, true, false)).toBe('dark');
    expect(resolveAkayTheme(null, false, false)).toBe('light');
  });

  it('renders all 12 accessible components with required ARIA semantics and non-color state cues', () => {
    const civic = adaptLegacyGraph(hotel, {
      id: 'linden-sample',
      name: 'Civic Center',
      floors: civicFloors.map(f => ({ ...f, metersPerPixel: METERS_PER_PIXEL })),
      sample: true,
    });
    const stepFree = routeFinder(civic, 'main-entrance', 'library', 'step-free');
    const shortest = routeFinder(civic, 'main-entrance', 'library', 'shortest');

    const html = renderToStaticMarkup(
      React.createElement(
        'div',
        { className: 'akay-ds', 'data-akay-theme': 'light' },
        React.createElement(Button, { pressed: true }, 'Toggle'),
        React.createElement(Button, { disabled: true }, 'Disabled'),
        React.createElement(IconButton, { label: 'Zoom in', icon: React.createElement('span', null, '+') }),
        React.createElement(SearchInput, {
          label: 'Destination',
          options: [{ id: 'library', label: 'Public library', meta: '2nd floor' }],
          value: 'Public',
          onChange: () => {},
          onSelect: () => {},
          error: 'Pick a valid room',
        }),
        React.createElement(SegmentedToggle, {
          label: 'Mode',
          options: [
            { value: 'step-free', label: 'Step-free' },
            { value: 'shortest', label: 'Shortest' },
          ],
          value: 'step-free',
          onChange: () => {},
        }),
        React.createElement(Card, { title: 'Sample Card', children: 'Body' }),
        React.createElement(BottomSheet, {
          title: 'Planner',
          detent: 'half',
          onDetentChange: () => {},
          children: 'Sheet body',
        }),
        React.createElement(FloorSwitcher, {
          floors: [
            { id: 0, short: '1F', name: '1st floor', hasRoute: true },
            { id: 1, short: '2F', name: '2nd floor', disabled: true },
          ],
          activeFloorId: 0,
          onChange: () => {},
        }),
        React.createElement(RouteCard, {
          mode: 'step-free',
          result: stepFree,
          selected: true,
          onSelect: () => {},
        }),
        React.createElement(RouteCard, {
          mode: 'shortest',
          result: shortest,
          selected: false,
          onSelect: () => {},
        }),
        React.createElement(StepList, { steps: stepFree.steps, activeIndex: 1 }),
        React.createElement(Legend, null),
        React.createElement(Toast, { tone: 'danger', message: 'Elevator closed' }),
        React.createElement(Dialog, { open: false, title: 'Share', onClose: () => {}, children: 'Link' }),
      ),
    );

    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-label="Zoom in"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('role="radio"');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('Selected');
    expect(html).toContain('Avoids 2 staircases');
    expect(html).toContain('stroke-dasharray="7 5"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('<dialog');
  });
});
