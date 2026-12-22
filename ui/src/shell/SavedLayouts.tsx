/** The layouts kept under a name (app/savedLayouts.ts): their row in View → Interface…, and File → Layout with the presets. */

import { Check } from 'lucide-react';
import { choosePreset, PRESETS, useInterface, type InterfacePreset } from '../app/interface';
import { applyLayout, deleteLayout, saveLayout, useSavedLayouts } from '../app/savedLayouts';
import { turnOnFlowExtras } from '../app/prefs';
import { notify, useUi } from '../app/store';
import { confirmAction, promptText } from './prompts';

export const PRESET_NAMES: Record<InterfacePreset, string> = { clean: 'Clean', comfortable: 'Comfortable', compact: 'Compact', focus: 'Focus', flow: 'Flow' };

export function pickPreset(p: InterfacePreset): void {
  choosePreset(p);
  if (p === 'flow') turnOnFlowExtras();
}

/** Asks a name and keeps the interface as it is under it; a name in use asks before it is replaced. */
export async function askToSaveLayout(): Promise<void> {
  const name = (await promptText('Layout name'))?.trim();
  if (!name) return;
  if (useSavedLayouts.getState().list.some((l) => l.name === name) && !(await confirmAction('A layout has this name already. Replace it?'))) return;
  if (saveLayout(name)) notify('Layout saved.');
}

export function SavedLayoutsRow() {
  const list = useSavedLayouts((s) => s.list);
  return (
    <div className="part-row" data-testid="saved-layouts">
      <span className="part-label">Saved layouts</span>
      <div className="saved-layouts">
        {list.map((l) => (
          <div className="saved-layout" key={l.name} data-layout={l.name}>
            <b data-no-i18n>{l.name}</b>
            <button type="button" className="btn" onClick={() => applyLayout(l.name)}>Apply</button>
            <button type="button" className="btn" title="Keep the interface as it is now under this name" onClick={() => { if (saveLayout(l.name)) notify('Layout saved.'); }}>Update</button>
            <button type="button" className="btn" onClick={() => void confirmAction('Delete this saved layout?').then((yes) => { if (yes) deleteLayout(l.name); })}>Delete</button>
          </div>
        ))}
        <button type="button" className="btn" data-action="save-layout" onClick={() => void askToSaveLayout()}>Save this layout…</button>
      </div>
      <span className="muted small">The panels, the ribbon, the tabs, the toolbars and the text size as they are now, kept under a name on this computer.</span>
    </div>
  );
}

/** File → Layout: the presets, the user's own, and keeping this one. */
export function LayoutItems({ run }: { run: (f: () => unknown) => () => void }) {
  const preset = useInterface((s) => s.preset);
  const list = useSavedLayouts((s) => s.list);
  return (
    <>
      {(Object.keys(PRESETS) as InterfacePreset[]).map((p) => (
        <button type="button" role="menuitem" key={p} data-preset={p} onClick={run(() => pickPreset(p))}><span>{PRESET_NAMES[p]}</span>{preset === p && <Check size={13} aria-hidden />}</button>
      ))}
      {list.length > 0 && <div className="menu-sep" role="separator" />}
      {list.map((l) => <button type="button" role="menuitem" key={l.name} data-layout={l.name} onClick={run(() => applyLayout(l.name))}><span data-no-i18n>{l.name}</span></button>)}
      <div className="menu-sep" role="separator" />
      <button type="button" role="menuitem" onClick={run(askToSaveLayout)}>Save this layout…</button>
      <button type="button" role="menuitem" onClick={run(() => useUi.setState({ dialog: 'interface' }))}>Interface…</button>
    </>
  );
}
