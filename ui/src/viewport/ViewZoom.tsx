/**
 * The zoom control at the bottom right of every view (forum topic 551): Fit, and a Zoom menu with the rest, the same in a plan,
 * a section or elevation and the 3D view. It starts the zoom commands, which the view in front serves (viewport/zoom.ts).
 */

import { Maximize, Search } from 'lucide-react';
import { runCommand } from '../app/commands';
import { useUi } from '../app/store';
import { useClean } from '../app/interface';
import { openContextMenu } from '../shell/ContextMenu';
import { zoomHost } from './zoom';
import { zoomMenuItems } from './viewMenus';

const fit = () => { const h = zoomHost(); if (h?.fitModel) h.fitModel(); else runCommand('app.zoomFit'); };

/** Fit as an icon of a 2D view's toolbar (Clean, where the corner keeps nothing over the drawing). */
export function FitIcon() {
  return <button type="button" className="icon" data-testid="view-fit" aria-label="Fit the model (ZE: everything)" title="Fit the model (ZE: everything)" onClick={fit}><Maximize size={14} /></button>;
}

/** The zoom menu as an icon of a 2D view's toolbar, under its … (Clean). */
export function ZoomIcon() {
  const hasSelection = useUi((s) => s.selected.length > 0);
  return (
    <button type="button" className="icon" data-testid="toolbar-zoom" aria-label="Zoom" title="Zoom" aria-haspopup="menu" onClick={(e) => {
      const r = e.currentTarget.getBoundingClientRect();
      openContextMenu(r.left, r.bottom + 4, zoomMenuItems({ paper: true, hasSelection }, runCommand, () => { zoomHost()?.actual(); }));
    }}><Search size={14} /></button>
  );
}

export function ViewZoom({ paper = false }: { paper?: boolean }) {
  const hasSelection = useUi((s) => s.selected.length > 0);
  if (useClean() && paper) return null;
  return (
    <div className="view-zoom" data-testid="view-zoom">
      <button type="button" className="view-zoom-btn" data-testid="view-zoom-menu" aria-label="Zoom" title="Zoom" aria-haspopup="menu"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          // At the corner the menu does not fit below the button: it opens upward, as the menus always flip to stay in the window.
          openContextMenu(r.left, r.top - 2, zoomMenuItems({ paper, hasSelection }, runCommand, () => { zoomHost()?.actual(); }));
        }}><Search size={14} /><span>Zoom</span></button>
      <button type="button" className="view-zoom-btn" data-testid="view-fit" aria-label="Fit the model (ZE: everything)" title="Fit the model (ZE: everything)"
        onClick={fit}><Maximize size={14} /></button>
    </div>
  );
}
