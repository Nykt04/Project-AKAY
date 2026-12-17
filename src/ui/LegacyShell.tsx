import '@fontsource/geist/latin-400.css';
import '@fontsource/geist/latin-500.css';
import '@fontsource/geist/latin-600.css';
import '../studio.css';
import '../usability.css';
import '../setup.css';
import '../features.css';
import '../concierge.css';
import '../theme.css';
import { Workspace } from '../Workspace';

/**
 * Lazy-loaded wrapper for legacy Studio (?view=studio) and Research (?view=research)
 * views so Phase 4's main wayfinding bundle stays small without losing existing tools.
 */
export default function LegacyShell() {
  return <Workspace />;
}
