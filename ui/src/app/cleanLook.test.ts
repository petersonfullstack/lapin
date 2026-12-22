import { describe, expect, it } from 'vitest';
import { cleanGroups, fitGroups } from './cleanLook';
import { findTool, ribbonTabs } from '../platform/modules';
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
    const tabs = ribbonTabs();
    const arch = cleanGroups(tabs.find((t) => t.id === 'architecture')!, findTool);
    expect(arch.shown.map((g) => g.label)).toEqual(['Build', 'Types', 'Joins', 'Room', 'Circulation', 'Modify']);
    expect(arch.shown[0].small?.map((t) => t.label)).toEqual(['Curved wall', 'Curtain wall', 'Floor opening', 'Roof window', 'Dormer']);
    expect(arch.shown[0].tools.map((t) => t.label)).toEqual(['Wall', 'Door', 'Window', 'Floor', 'Roof']);
    // The right rail is off in Clean: every discipline has Move, Copy and the rest on its own band, once.
    for (const id of ['structure', 'mep', 'site']) expect(cleanGroups(tabs.find((t) => t.id === id)!, findTool).shown.filter((g) => g.label === 'Modify'), id).toHaveLength(1);
    for (const tab of tabs) {
      const { shown, more } = cleanGroups(tab, findTool);
      const placed = new Set([...ids(shown), ...ids(more)]);
      expect(ids(tab.groups).filter((id) => !placed.has(id)), tab.id).toEqual([]);
    }
  });
});
