import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function runAxeAudit(page: Page, contextLabel: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const formatted = results.violations.map(v => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 5).map(n => ({ target: n.target, failureSummary: n.failureSummary })),
  }));
  expect(formatted, `WCAG 2.1 AA violations on ${contextLabel}`).toEqual([]);
}

async function dismissOnboardingIfVisible(page: Page) {
  const skipBtn = page.getByRole('button', { name: 'Skip guide' });
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
  }
}

async function waitForWayfindingReady(page: Page) {
  await expect(page.locator('#akay-from-input')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.akay-map__svg')).toBeVisible({ timeout: 15_000 });
}

test.describe('Phase 6: Automated WCAG 2.1 AA (axe-core) audits', () => {
  const themes = ['light', 'dark', 'high-contrast'] as const;

  for (const theme of themes) {
    test(`Wayfinding mobile 375x812 — ${theme} theme`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/?theme=${theme}`);
      await waitForWayfindingReady(page);
      await dismissOnboardingIfVisible(page);
      await runAxeAudit(page, `Wayfinding mobile (${theme})`);

      // Zero horizontal overflow at 375px
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `Horizontal overflow on 375px (${theme})`).toBeLessThanOrEqual(1);
    });

    test(`Wayfinding desktop 1280x900 — ${theme} theme`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/?theme=${theme}`);
      await waitForWayfindingReady(page);
      await dismissOnboardingIfVisible(page);
      await runAxeAudit(page, `Wayfinding desktop (${theme})`);
    });
  }

  test('Multi-Building Campus & Regional Shopping Mall routes pass axe-core', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/?plan=campus&theme=light');
    await waitForWayfindingReady(page);
    await dismissOnboardingIfVisible(page);
    await runAxeAudit(page, 'Campus mobile 375px');

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?plan=mall&theme=light');
    await waitForWayfindingReady(page);
    await dismissOnboardingIfVisible(page);
    await runAxeAudit(page, 'Regional Shopping Mall desktop');
  });

  test('Living Styleguide (?view=styleguide) passes axe-core across Light, Dark, High-Contrast', async ({ page }) => {
    for (const theme of themes) {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/?view=styleguide&theme=${theme}`);
      await expect(page.getByRole('heading', { name: /Design System/i })).toBeVisible({ timeout: 15_000 });
      await runAxeAudit(page, `Styleguide mobile 375px (${theme})`);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `Styleguide overflow at 375px (${theme})`).toBeLessThanOrEqual(1);
    }
  });

  test('Floor Plan Editor (?view=editor) passes axe-core on tablet (820px) and desktop (1280px)', async ({ page }) => {
    for (const vp of [
      { width: 820, height: 1024, url: '/?view=editor&plan=civic&theme=light', label: 'tablet 820px (Civic copy, light)' },
      { width: 1280, height: 900, url: '/?view=editor&plan=civic&theme=high-contrast', label: 'desktop 1280px (Civic copy, high-contrast)' },
      { width: 1280, height: 900, url: '/?view=editor&theme=dark', label: 'desktop 1280px (empty editor, dark)' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(vp.url);
      await expect(page.locator('#akay-editor-name')).toBeVisible({ timeout: 15_000 });
      await runAxeAudit(page, `Floor Plan Editor ${vp.label}`);
    }
  });

  test('Invalid deep link recovery edge state passes axe-core', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/?from=does-not-exist&to=also-missing&plan=civic');
    await waitForWayfindingReady(page);
    await dismissOnboardingIfVisible(page);
    await expect(page.getByText(/was not found/i)).toBeVisible();
    await runAxeAudit(page, 'Invalid deep link edge state');
  });
});

test.describe('Phase 6: Custom geometry, touch targets, flat SVG routes, reduced motion (DR-5)', () => {
  test('Touch targets >= 44x44px, flat solid vs dashed SVG route styling, and reduced-motion collapse', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/?from=main-entrance&to=library&theme=light');
    await waitForWayfindingReady(page);
    await dismissOnboardingIfVisible(page);

    // Verify all visible interactive buttons meet >= 44px height (or width >= 44px for icon buttons)
    const tinyControls = await page.evaluate(() => {
      const issues: string[] = [];
      const els = document.querySelectorAll<HTMLElement>('button, [role="radio"], [role="tab"], select');
      for (const el of els) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        // Skip hidden SR-only or offscreen dialog children
        const style = window.getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none') continue;
        if (rect.width < 43.5 || rect.height < 43.5) {
          issues.push(`${el.tagName}:${el.getAttribute('aria-label') || el.textContent?.trim() || el.id} (${Math.round(rect.width)}x${Math.round(rect.height)})`);
        }
      }
      return issues;
    });
    expect(tinyControls, 'Interactive controls below 44x44px touch target').toEqual([]);

    // Verify flat non-neumorphic SVG routes render solid (step-free) and dashed (shortest) with opaque halos
    const svgChecks = await page.evaluate(() => {
      const stepFree = document.querySelector('[data-route-layer="step-free"]');
      const shortest = document.querySelector('[data-route-layer="shortest"]');
      const halos = document.querySelectorAll('[data-route-layer="halo"]');
      return {
        hasStepFree: !!stepFree,
        hasShortest: !!shortest,
        stepFreeDash: stepFree ? window.getComputedStyle(stepFree).strokeDasharray : null,
        shortestDash: shortest ? window.getComputedStyle(shortest).strokeDasharray : null,
        haloCount: halos.length,
        hasFilterShadow: stepFree ? window.getComputedStyle(stepFree).filter : 'none',
      };
    });
    expect(svgChecks.hasStepFree).toBe(true);
    expect(svgChecks.hasShortest).toBe(true);
    expect(svgChecks.haloCount).toBeGreaterThanOrEqual(1);
    expect(svgChecks.stepFreeDash).toBe('none');
    expect(svgChecks.shortestDash).not.toBe('none');
    expect(svgChecks.hasFilterShadow).toBe('none');

    // Verify prefers-reduced-motion collapses CSS transition duration
    const transitionMs = await page.evaluate(() => {
      const btn = document.querySelector<HTMLElement>('.akay-btn');
      return btn ? window.getComputedStyle(btn).transitionDuration : '0s';
    });
    expect(transitionMs).toMatch(/^(0s|0\.001ms|0\.01ms|1e-05s)$/);
  });
});

test.describe('Phase 6: Keyboard-only walkthrough (0 mouse clicks)', () => {
  for (const vp of [
    { width: 375, height: 812, name: 'Mobile 375px' },
    { width: 1280, height: 900, name: 'Desktop 1280px' },
  ]) {
    test(`${vp.name}: complete all 3 core tasks + skip links + dialog Escape focus return`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      // Pre-mark onboarding seen? No — dismiss onboarding using keyboard only!
      await page.goto('/');
      await waitForWayfindingReady(page);

      // 0. Exercise skip link to jump straight to route controls via keyboard
      await page.keyboard.press('Tab');
      const firstFocusedHref = await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'));
      expect(firstFocusedHref).toBe('#route-controls');
      await page.keyboard.press('Enter');

      // Dismiss onboarding with keyboard if visible
      const skipGuide = page.getByRole('button', { name: 'Skip guide' });
      if (await skipGuide.isVisible()) {
        await skipGuide.focus();
        await page.keyboard.press('Enter');
        await expect(skipGuide).toBeHidden();
      }

      // TASK 1: Find a route using keyboard-only combobox interaction (Main Entrance -> Function Hall 1)
      const toInput = page.locator('#akay-to-input');
      await toInput.focus();
      await page.keyboard.press('Control+A');
      await page.keyboard.type('Function Hall 1');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Enter');

      await expect(toInput).toHaveValue(/Function Hall 1/i);
      await expect(page).toHaveURL(/from=main-entrance/);
      await expect(page).toHaveURL(/to=hall-1/);
      await expect(page.getByRole('heading', { name: /Turn-by-turn directions/i })).toBeVisible();

      // TASK 2: Compare Shortest vs Step-free using keyboard arrow navigation on SegmentedToggle
      const stepFreeRadio = page.getByRole('radio', { name: /Step-free \(BP 344\)/i });
      const shortestRadio = page.getByRole('radio', { name: /^Shortest$/i });
      await expect(stepFreeRadio).toHaveAttribute('aria-checked', 'true');
      await stepFreeRadio.focus();
      await page.keyboard.press('ArrowRight');
      await expect(shortestRadio).toHaveAttribute('aria-checked', 'true');
      await expect(page).toHaveURL(/mode=shortest/);

      // Switch back to Step-free via ArrowLeft
      await page.keyboard.press('ArrowLeft');
      await expect(stepFreeRadio).toHaveAttribute('aria-checked', 'true');
      await expect(page).toHaveURL(/mode=stepfree/);

      // Verify plain-language comparison explanation is visible (avoids stairs / uses elevator/ramp)
      await expect(page.getByRole('region', { name: 'Route comparison' })).toContainText(/Step-free|Shortest/i);

      // TASK 3: Share link via keyboard & verify Escape returns focus to trigger button
      const viewUrlBtn = page.getByRole('button', { name: 'View URL' });
      await viewUrlBtn.focus();
      await page.keyboard.press('Enter');

      const shareDialog = page.getByRole('dialog', { name: 'Share Route Link' });
      await expect(shareDialog).toBeVisible();
      const shareUrlVal = await page.locator('#akay-share-url-input').inputValue();
      expect(shareUrlVal).toContain('from=main-entrance');
      expect(shareUrlVal).toContain('to=hall-1');
      expect(shareUrlVal).toContain('mode=stepfree');

      // Press Escape to close dialog and assert focus returns to the opening trigger
      await page.keyboard.press('Escape');
      await expect(shareDialog).toBeHidden();
      await expect(viewUrlBtn).toBeFocused();
    });
  }

  test('Desktop 1280px: clicking and dragging From/To dropdown scrollbar keeps listbox open', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?plan=civic');
    await waitForWayfindingReady(page);
    await dismissOnboardingIfVisible(page);

    for (const inputSel of ['#akay-from-input', '#akay-to-input']) {
      const input = page.locator(inputSel);
      await input.click();

      const listbox = page.locator(`${inputSel}-listbox`);
      await expect(listbox).toBeVisible();

      const metrics = await listbox.evaluate(el => ({
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        optionCount: el.querySelectorAll('[role="option"]').length,
      }));
      expect(metrics.optionCount).toBeGreaterThan(8);
      expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);

      // Click and drag on the native right-edge vertical scrollbar track
      const box = (await listbox.boundingBox())!;
      const scrollbarX = box.x + box.width - 4;
      await page.mouse.move(scrollbarX, box.y + 30);
      await page.mouse.down();
      await page.mouse.move(scrollbarX, box.y + box.height - 30, { steps: 5 });
      await expect(listbox).toBeVisible();
      await page.mouse.up();
      await expect(listbox).toBeVisible();

      // Clicking outside closes the dropdown cleanly
      await page.locator('.akay-header__title').click();
      await expect(listbox).toBeHidden();
    }
  });
});
