/**
 * Layouts kept under a name (View → Interface… and File → Layout): the interface as it stands now (its parts, the workspace and
 * its tabs, the panels, the ribbon's place, the floating toolbars, the hidden tools, the status bar, the text size), put back in
 * one click. Kept in this browser's storage, like the preferences they gather. What is read back goes through each part's own
 * reader, so a layout from an older Lapin loads with what it does not know at its default.
 */

import { create } from 'zustand';
import { initialSettings, INTERFACE_REV, setInterface, useInterface } from './interface';
import { keptPanels, readPanels, restorePanels } from './panels';
import { restoreDock, useRibbonDock } from './ribbonDock';
import { setRibbonOpen, readRibbonOpen, useRibbonOpen } from './ribbonOpen';
import { restoreBars, useBars } from './bars';
import { restoreHiddenTools, useHiddenTools } from './hiddenTools';
import { QUICK_CONTROLS, readQuick, setQuickShown, useStatusQuick } from './statusQuick';
import { readLayoutStyle, setLayoutStyle, useLayoutStyle } from './layoutStyle';
import { setMenusInsteadOfRibbon, useClassicMenus } from './classicMenus';
import { setToolColumnOpen, toolColumnShown } from '../shell/toolColumnState';
import { projectMapShown, setProjectMapOpen } from '../shell/projectMapState';
import { readPrefs, setPrefs, usePrefs } from './prefs';

export interface SavedLayout { name: string; state: Record<string, unknown> }

/** The interface as it is now, as plain data. */
export function takeLayout(): Record<string, unknown> {
  const { parts, workspace, mine, hiddenTabs } = useInterface.getState();
  const { uiTextSize, compactProps, iconColours, iconPalette } = usePrefs.getState();
  return structuredClone({
    interface: { parts, workspace, mine, hiddenTabs },
    panels: keptPanels(),
    ribbonOpen: useRibbonOpen.getState(),
    ribbonDock: useRibbonDock.getState(),
    bars: useBars.getState(),
    hiddenTools: useHiddenTools.getState().ids,
    statusQuick: useStatusQuick.getState(),
    layoutStyle: useLayoutStyle.getState(),
    menusInsteadOfRibbon: useClassicMenus.getState().insteadOfRibbon,
    toolColumn: toolColumnShown(),
    projectMap: projectMapShown(),
    prefs: { uiTextSize, compactProps, iconColours, iconPalette },
  });
}

/** The interface put as a layout has it. */
export function putLayout(state: Record<string, unknown>): void {
  const s = initialSettings({ ...(state.interface as object | undefined), chosen: true, rev: INTERFACE_REV }, { web: false, height: 900 });
  // The interface first: choosing its parts moves the panels and the text size, which the layout's own then set.
  setInterface({ ...s, chosen: true });
  restorePanels(readPanels(state.panels), s.parts.panels === 'hidden');
  setRibbonOpen(readRibbonOpen(state.ribbonOpen));
  restoreDock(state.ribbonDock);
  restoreBars(state.bars);
  restoreHiddenTools(state.hiddenTools);
  const quick = readQuick(state.statusQuick);
  for (const c of QUICK_CONTROLS) setQuickShown(c, quick[c]);
  setLayoutStyle(readLayoutStyle(state.layoutStyle));
  setMenusInsteadOfRibbon(state.menusInsteadOfRibbon === true);
  if (toolColumnShown() !== (state.toolColumn === true)) setToolColumnOpen(state.toolColumn === true);
  if (projectMapShown() !== (state.projectMap === true)) setProjectMapOpen(state.projectMap === true);
  const { uiTextSize, compactProps, iconColours, iconPalette } = readPrefs({ ...usePrefs.getState(), ...(state.prefs as object | undefined) });
  setPrefs({ uiTextSize, compactProps, iconColours, iconPalette });
}

const KEY = 'lapin.layouts';

/** The layouts from what was kept: each with a name of its own and a state; anything else left out. */
export function readLayouts(stored: unknown): SavedLayout[] {
  if (!Array.isArray(stored)) return [];
  const out: SavedLayout[] = [];
  for (const x of stored as Partial<SavedLayout>[]) {
    const name = typeof x?.name === 'string' ? x.name.trim() : '';
    if (name && x.state && typeof x.state === 'object' && !out.some((l) => l.name === name)) out.push({ name, state: x.state });
  }
  return out;
}

function stored(): unknown {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export const useSavedLayouts = create<{ list: SavedLayout[] }>(() => ({ list: readLayouts(stored()) }));

function keep(list: SavedLayout[]): void {
  useSavedLayouts.setState({ list });
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* kept for this session */ }
}

/** Keeps the interface as it is now under a name; a layout with that name is replaced where it stands. False without a name. */
export function saveLayout(name: string): boolean {
  const n = name.trim();
  if (!n) return false;
  const made = { name: n, state: takeLayout() };
  const { list } = useSavedLayouts.getState();
  keep(list.some((l) => l.name === n) ? list.map((l) => (l.name === n ? made : l)) : [...list, made]);
  return true;
}

export const deleteLayout = (name: string): void => keep(useSavedLayouts.getState().list.filter((l) => l.name !== name));

export function applyLayout(name: string): void {
  const found = useSavedLayouts.getState().list.find((l) => l.name === name);
  if (found) putLayout(found.state);
}
