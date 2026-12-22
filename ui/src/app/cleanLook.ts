/**
 * The Clean interface (View → Interface…, `chrome: 'clean'`): what each tab's band shows by name, what waits under its More, how
 * many groups the window holds, and the text size and browser width it is drawn at. Nothing is taken out: a tool not on the band
 * is in the tab's More, in Commands… and on its keys.
 */

import type { RibbonGroupDef, RibbonTabDef, ToolDef } from '../platform/module';
import { groupLayout } from './ribbonLayout';
import { DEFAULT_BROWSER_WIDTH, setPanelWidth, usePanels } from './panels';
import { setPrefs, usePrefs, UI_TEXT_DEFAULT, UI_TEXT_MIN } from './prefs';

/** A group of the clean band by its tools' ids; an id the edition lacks is left out. */
interface CleanGroup { label: string; tools: readonly string[]; small: readonly string[] }

const MODIFY = 'Modify';
/** The general tools a modelling tab ends with (the right rail is off in Clean). */
const MODIFY_SMALL = ['move', 'copy', 'rotate', 'mirror', 'delete', 'similar', 'match', 'moveToStorey'].map((x) => `modify.${x}`);

/** The tabs that model: each ends with the general tools, unless it has a Modify of its own (Studio's). */
const MODELLING = new Set(['architecture', 'interior', 'structure', 'wood', 'steel', 'rebar', 'site', 'urban', 'rail', 'mep', 'studio']);

const arch = (...ids: string[]) => ids.map((x) => `architecture.${x}`);
/** The tabs with a band of their own choosing; any other tab shows its groups as they are, as many as fit. */
const CLEAN_GROUPS: Record<string, readonly CleanGroup[]> = {
  architecture: [
    { label: 'Build', tools: arch('wall', 'door', 'window', 'slab', 'roof'), small: arch('curvedWall', 'curtainWall', 'slabOpening', 'roofWindow', 'roofDormer') },
    { label: 'Types', tools: arch('wallTypes', 'slabTypes', 'joineryTypes'), small: arch('curtainTypes') },
    { label: 'Joins', tools: ['architecture.join', 'core.mitre', 'core.butt', 'core.swap', 'architecture.mitreNew'], small: arch('attachRoof', 'detachRoof') },
    { label: 'Room', tools: arch('room'), small: [] },
    { label: 'Circulation', tools: arch('stair', 'stairTypes'), small: [] },
  ],
};

const all = (g: RibbonGroupDef): ToolDef[] => [...g.tools, ...(g.small ?? [])];
/** A tool's own tools (a pulldown's list, flat), or itself. */
export const leaves = (t: ToolDef): ToolDef[] => (t.items?.length ? t.items.flatMap(leaves) : [t]);
const isGeneral = (g: RibbonGroupDef) => all(g).some((t) => t.id === 'modify.move');

/** A tab's groups as Clean arranges them: `shown` on the band (while they fit), `more` always under More. `find` resolves an id. */
export function cleanGroups(tab: RibbonTabDef, find: (id: string) => ToolDef | null): { shown: RibbonGroupDef[]; more: RibbonGroupDef[] } {
  const some = (ids: readonly string[]) => ids.map(find).filter((t): t is ToolDef => t !== null);
  const curated = CLEAN_GROUPS[tab.id];
  const shown: RibbonGroupDef[] = curated
    ? curated.map((g) => ({ label: g.label, tools: some(g.tools), small: some(g.small), discipline: tab.groups.find((x) => x.label === g.label)?.discipline }))
    : tab.groups.filter((g) => !isGeneral(g)).map((g) => ({ ...g, ...groupLayout(g, true) }));
  if ((MODELLING.has(tab.id) || tab.groups.some(isGeneral)) && !shown.some((g) => g.label === MODIFY)) shown.push({ label: MODIFY, tools: [], small: some(MODIFY_SMALL) });
  const onBand = new Set(shown.flatMap(all).flatMap((t) => [t, ...leaves(t)]).map((t) => t.id));
  const more = tab.groups
    .map((g) => ({ ...g, tools: all(g).flatMap(leaves).filter((t) => !onBand.has(t.id)), small: [] }))
    .filter((g) => g.tools.length > 0);
  return { shown: shown.filter((g) => all(g).length > 0), more };
}

/**
 * Which groups a width holds, one flag per group: all of them, else folded from the end into More until the rest fits; the last
 * one stays while another can go (`keepLast`: a tab's Modify).
 */
export function fitGroups(widths: readonly number[], available: number, more: number, keepLast = false): boolean[] {
  const on = widths.map(() => true);
  let used = more + widths.reduce((a, b) => a + b, 0);
  const last = widths.length - 1;
  const order = widths.map((_, i) => last - i);
  if (keepLast && order.length > 1) order.push(order.shift()!);
  for (const i of order) {
    if (used <= available) break;
    on[i] = false;
    used -= widths[i];
  }
  return on;
}

export const endsInModify = (groups: readonly RibbonGroupDef[]): boolean => groups[groups.length - 1]?.label === MODIFY;

/** Clean's text size, and the browser's width at it. */
const CLEAN_TEXT = UI_TEXT_MIN;
const CLEAN_BROWSER = 290;

/** The sizes Clean is drawn at, put on when it is chosen: only over the defaults, never over the user's own. */
export function fitToClean(): void {
  if (usePrefs.getState().uiTextSize === UI_TEXT_DEFAULT) setPrefs({ uiTextSize: CLEAN_TEXT });
  if (usePanels.getState().browserWidth === DEFAULT_BROWSER_WIDTH) setPanelWidth('browser', CLEAN_BROWSER);
}

/** Leaving Clean, the defaults come back where its own sizes still are. */
export function leaveClean(): void {
  if (usePrefs.getState().uiTextSize === CLEAN_TEXT) setPrefs({ uiTextSize: UI_TEXT_DEFAULT });
  if (usePanels.getState().browserWidth === CLEAN_BROWSER) setPanelWidth('browser', DEFAULT_BROWSER_WIDTH);
}
