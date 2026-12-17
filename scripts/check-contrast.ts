import { computeContrastAudit, type AkayTheme } from '../src/ui/themes/palette.ts';

const themes: AkayTheme[] = ['light', 'dark', 'high-contrast'];
const rows = computeContrastAudit(themes);
const failures = rows.filter(r => !r.pass);

console.log('# Project AKAY — Computed WCAG 2.1 Contrast Audit\n');
for (const theme of themes) {
  console.log(`## Theme: \`${theme}\`\n`);
  console.log('| Pair | Foreground | Background | Ratio | Min | Status |');
  console.log('|---|---|---|---:|---:|---|');
  for (const r of rows.filter(item => item.theme === theme)) {
    const status = r.pass ? `PASS (${r.grade})` : 'FAIL';
    console.log(
      `| ${r.label} | \`${r.fgHex}\` (\`${r.fgToken}\`) | \`${r.bgHex}\` (\`${r.bgToken}\`) | **${r.ratio.toFixed(2)}:1** | ${r.required.toFixed(1)}:1 | ${status} |`,
    );
  }
  console.log('');
}

if (failures.length > 0) {
  console.error(`\nFAILED: ${failures.length} token pair(s) did not meet contrast thresholds:`);
  for (const f of failures) {
    console.error(` - [${f.theme}] ${f.label}: ${f.fgHex} on ${f.bgHex} = ${f.ratio.toFixed(2)}:1 (min ${f.required.toFixed(1)}:1)`);
  }
  process.exit(1);
}

console.log(`ALL ${rows.length} TOKEN PAIRS PASSED ACROSS 3 THEMES.`);
