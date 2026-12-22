/**
 * The Clean interface (View → Interface…, `chrome: 'clean'`): what each tab's band shows by name, what waits under its More, how
 * many groups the window holds, and the text size and browser width it is drawn at. Nothing is taken out: a tool not on the band
 * is in the tab's More, in Commands… and on its keys.
 */

import type { RibbonGroupDef, RibbonTabDef, ToolDef } from '../platform/module';
import { groupLayout } from './ribbonLayout';
import { visibleGroups } from './hiddenTools';
import { DEFAULT_BROWSER_WIDTH, setBrowserWidth, usePanels } from './panels';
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

/** A modelling tab with every general tool (`general`): their rail is off in Clean, so each discipline carries them itself. */
export function withGeneral(tab: RibbonTabDef, general: readonly ToolDef[]): RibbonTabDef {
  if (!MODELLING.has(tab.id) || tab.groups.some(isGeneral) || general.length === 0) return tab;
  return { ...tab, groups: [...tab.groups, { label: MODIFY, tools: [], small: [...general] }] };
}

/** A tool of the clean band that stands on its tab inside another without being in its list: hidden with it. */
const PART_OF: Record<string, readonly string[]> = { 'architecture.opening': arch('door', 'window', 'slabOpening', 'roofWindow', 'roofDormer') };

/**
 * A tab's groups as Clean arranges them: `shown` on the band (while they fit), `more` always under More. `find` resolves an id;
 * `hidden`: the tools the user hid, a pulldown hidden taking its own with it.
 */
export function cleanGroups(full: RibbonTabDef, find: (id: string) => ToolDef | null, hidden: ReadonlySet<string> = new Set()): { shown: RibbonGroupDef[]; more: RibbonGroupDef[] } {
  const tab = { ...full, groups: visibleGroups(full.groups, hidden) };
  const left = new Set(tab.groups.flatMap(all).flatMap(leaves).map((t) => t.id));
  const gone = new Set([...hidden, ...[...hidden].flatMap((id) => PART_OF[id] ?? []), ...full.groups.flatMap(all).flatMap(leaves).map((t) => t.id).filter((id) => !left.has(id))]);
  const some = (ids: readonly string[]) => ids.filter((id) => !gone.has(id)).map(find).filter((t): t is ToolDef => t !== null);
  const curated = CLEAN_GROUPS[tab.id];
  const shown: RibbonGroupDef[] = curated
    ? curated.map((g) => ({ label: g.label, tools: some(g.tools), small: some(g.small), discipline: tab.groups.find((x) => x.label === g.label)?.discipline }))
    : tab.groups.filter((g) => !isGeneral(g)).map((g) => ({ ...g, ...groupLayout(g, true), named: undefined }));
  if (tab.groups.some(isGeneral) && !shown.some((g) => g.label === MODIFY)) shown.push({ label: MODIFY, tools: [], small: some(MODIFY_SMALL) });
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

const KEY = 'lapin.cleanSizes';
/** Which of its sizes Clean put on: leaving it undoes those only, never a size the user already had. */
interface Applied { text: boolean; browser: boolean }
function storedApplied(): Applied {
  // Nothing kept while Clean is on: its sizes were put on before this was noted.
  try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Applied> | null; return { text: o?.text !== false, browser: o?.browser !== false }; } catch { return { text: true, browser: true }; }
}
let applied = storedApplied();
function keepApplied(a: Applied): void {
  applied = a;
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* kept for this session */ }
}

/** The sizes Clean is drawn at, put on when it is chosen: only over the defaults, never over the user's own. */
export function fitToClean(): void {
  const on = { text: usePrefs.getState().uiTextSize === UI_TEXT_DEFAULT, browser: usePanels.getState().browserWidth === DEFAULT_BROWSER_WIDTH };
  if (on.text) setPrefs({ uiTextSize: CLEAN_TEXT });
  if (on.browser) setBrowserWidth(CLEAN_BROWSER);
  keepApplied(on);
}

/** Leaving Clean, the defaults come back where Clean put its own sizes and they still are. */
export function leaveClean(): void {
  if (applied.text && usePrefs.getState().uiTextSize === CLEAN_TEXT) setPrefs({ uiTextSize: UI_TEXT_DEFAULT });
  if (applied.browser && usePanels.getState().browserWidth === CLEAN_BROWSER) setBrowserWidth(DEFAULT_BROWSER_WIDTH);
}
