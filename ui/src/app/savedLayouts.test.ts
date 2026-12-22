import { beforeEach, describe, expect, it } from 'vitest';
import { applyLayout, deleteLayout, readLayouts, saveLayout, useSavedLayouts } from './savedLayouts';
import { choosePart, choosePreset, chooseWorkspace, useInterface } from './interface';
import { setPanelWidth, togglePanel, usePanels } from './panels';
import { setToolsHidden, useHiddenTools } from './hiddenTools';
import { setPrefs, usePrefs } from './prefs';

describe('the saved layouts', () => {
  beforeEach(() => useSavedLayouts.setState({ list: [] }));

  it('puts back the parts, the workspace, the panels, the hidden tools and the text size as they were kept', () => {
    choosePreset('clean');
    choosePart('rows', 'dense');
    chooseWorkspace('mep');
    setPanelWidth('browser', 333);
    if (usePanels.getState().propsOpen) togglePanel('props');
    setToolsHidden(['architecture.wall'], true);
    setPrefs({ uiTextSize: 110 });
    expect(saveLayout('  Mine ')).toBe(true);

    choosePreset('focus');
    chooseWorkspace('all');
    setToolsHidden(['architecture.wall'], false);
    setPrefs({ uiTextSize: 100 });
    applyLayout('Mine');

    expect(useInterface.getState()).toMatchObject({ preset: 'custom', workspace: 'mep', parts: { chrome: 'clean', rows: 'dense' } });
    expect(usePanels.getState()).toMatchObject({ browserWidth: 333, browserOpen: true, propsOpen: false, railsHidden: false });
    expect(useHiddenTools.getState().ids).toContain('architecture.wall');
    expect(usePrefs.getState().uiTextSize).toBe(110);
  });

  it('replaces a layout of the same name, deletes one, and refuses an empty name', () => {
    saveLayout('A'); saveLayout('B');
    setPrefs({ uiTextSize: 120 });
    saveLayout('A');
    expect(useSavedLayouts.getState().list.map((l) => l.name)).toEqual(['A', 'B']);
    expect(useSavedLayouts.getState().list[0].state.prefs).toMatchObject({ uiTextSize: 120 });
    deleteLayout('A');
    expect(useSavedLayouts.getState().list.map((l) => l.name)).toEqual(['B']);
    expect(saveLayout('  ')).toBe(false);
  });

  it('reads back only layouts with a name of their own and a state', () => {
    expect(readLayouts([{ name: 'A', state: {} }, { name: 'A', state: {} }, { name: '', state: {} }, { name: 'B' }, null, 3])).toEqual([{ name: 'A', state: {} }]);
    expect(readLayouts('x')).toEqual([]);
  });
});
