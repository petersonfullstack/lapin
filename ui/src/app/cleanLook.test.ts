import { describe, expect, it } from 'vitest';
import { cleanGroups, fitGroups, fitToClean, leaveClean, withGeneral } from './cleanLook';
import { setBrowserWidth, setLayout, usePanels } from './panels';
import { setPrefs, usePrefs } from './prefs';
import { findTool, generalTools, ribbonTabs } from '../platform/modules';
import type { RibbonGroupDef } from '../platform/module';

const ids = (g: RibbonGroupDef[]) => g.flatMap((x) => [...x.tools, ...(x.small ?? [])]).flatMap((t) => (t.items?.length ? t.items : [t])).map((t) => t.id);

describe('the clean band', () => {
  it('folds groups from the end into More until the rest fits, Modify last', () => {
    expect(fitGroups([100, 100, 100], 360, 50)).toEqual([true, true, true]);
    expect(fitGroups([100, 100, 100], 349, 50)).toEqual([true, true, false]);
    expect(fitGroups([100, 100, 100], 349, 50, true)).toEqual([true, false, true]);
    expect(fitGroups([100, 100, 100], 60, 50, true)).toEqual([false, false, false]);
  });

  it('gives Architecture the main tools by name, and leaves no tool of any tab without a place', () => {
    const tabs = ribbonTabs().map((t) => withGeneral(t, generalTools()));
    const arch = cleanGroups(tabs.find((t) => t.id === 'architecture')!, findTool);
    expect(arch.shown.map((g) => g.label)).toEqual(['Build', 'Types', 'Joins', 'Room', 'Circulation', 'Modify']);
    expect(arch.shown[0].small?.map((t) => t.label)).toEqual(['Curved wall', 'Curtain wall', 'Floor opening', 'Roof window', 'Dormer']);
    expect(arch.shown[0].tools.map((t) => t.label)).toEqual(['Wall', 'Door', 'Window', 'Floor', 'Roof']);
    // The right rail is off in Clean: every discipline has Move, Copy and the rest on its own band, once.
    for (const id of ['structure', 'mep', 'site']) expect(cleanGroups(tabs.find((t) => t.id === id)!, findTool).shown.filter((g) => g.label === 'Modify'), id).toHaveLength(1);
    // …and the general tools the band leaves out (Align, Array, Trim, Pin…) under its More, Studio's too.
    for (const id of ['architecture', 'structure', 'mep', 'studio']) {
      const { shown, more } = cleanGroups(tabs.find((t) => t.id === id)!, findTool);
      const placed = new Set([...ids(shown), ...ids(more)]);
      expect(generalTools().flatMap((t) => t.items ?? [t]).map((t) => t.id).filter((x) => !placed.has(x)), id).toEqual([]);
    }
    for (const tab of tabs) {
      const { shown, more } = cleanGroups(tab, findTool);
      const placed = new Set([...ids(shown), ...ids(more)]);
      expect(ids(tab.groups).filter((id) => !placed.has(id)), tab.id).toEqual([]);
    }
  });

  it('leaves out what the user hid: a pulldown with all its tools, a tool on its own, Opening with its kinds', () => {
    const arch = ribbonTabs().find((t) => t.id === 'architecture')!;
    const left = (...hidden: string[]) => { const { shown, more } = cleanGroups(arch, findTool, new Set(hidden)); return [...ids(shown), ...ids(more)]; };
    expect(left()).toEqual(expect.arrayContaining(['architecture.wall', 'architecture.curvedWall', 'architecture.door']));
    for (const id of ['architecture.wall', 'architecture.curvedWall']) expect(left('architecture.wallTools')).not.toContain(id);
    expect(left('architecture.curvedWall')).toContain('architecture.wall');
    expect(left('architecture.curvedWall')).not.toContain('architecture.curvedWall');
    expect(left('architecture.opening')).not.toContain('architecture.door');
  });

  it('puts its sizes over the defaults only, on the browser itself, and takes back only what it put', () => {
    setLayout('bothRight');
    usePanels.setState({ browserOpen: false, propsOpen: true, browserWidth: 250, propsWidth: 340 });
    setPrefs({ uiTextSize: 100 });
    fitToClean();
    expect([usePrefs.getState().uiTextSize, usePanels.getState().browserWidth, usePanels.getState().propsWidth]).toEqual([90, 290, 340]);
    leaveClean();
    expect([usePrefs.getState().uiTextSize, usePanels.getState().browserWidth]).toEqual([100, 250]);
    setPrefs({ uiTextSize: 90 }); setBrowserWidth(290);
    fitToClean(); leaveClean();
    expect([usePrefs.getState().uiTextSize, usePanels.getState().browserWidth]).toEqual([90, 290]);
  });
});
