/**
 * The band in Clean (app/cleanLook.ts): the tab's main groups with names, as many as the window holds, and More at its end with
 * every other tool of the tab, group by group. The groups are laid out once more out of sight, to know their widths.
 */

import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, Ellipsis } from 'lucide-react';
import { Band } from './Ribbon';
import { openContextMenu, type MenuItem } from './ContextMenu';
import { pressTool, shownPulldownTool, usePulldownActive } from './pulldown';
import { cleanGroups, endsInModify, fitGroups, leaves } from '../app/cleanLook';
import { useHiddenTools, useToolsDialogTab } from '../app/hiddenTools';
import { usePrefs } from '../app/prefs';
import { useUi } from '../app/store';
import { findTool } from '../platform/modules';
import type { RibbonGroupDef, RibbonTabDef, ToolDef } from '../platform/module';

/** A group's entries under More: its tools, a pulldown's one by one. */
const entry = (g: RibbonGroupDef): MenuItem => ({
  label: g.label, onSelect: () => undefined,
  submenu: [...g.tools, ...(g.small ?? [])].flatMap(leaves).map((t) => ({
    label: t.label, icon: <t.icon size={14} strokeWidth={1.6} />, disabled: t.enabled ? !t.enabled() : false, onSelect: () => pressTool(t),
  })),
});

/** One entry per group name: a group with some tools on the band and the rest under More is listed once. */
function byLabel(groups: RibbonGroupDef[]): RibbonGroupDef[] {
  const out = new Map<string, RibbonGroupDef>();
  for (const g of groups) {
    const had = out.get(g.label);
    out.set(g.label, had ? { ...had, tools: [...had.tools, ...(had.small ?? []), ...g.tools, ...(g.small ?? [])], small: [] } : g);
  }
  return [...out.values()];
}

/** A group's shape without its buttons' work, for its width: the names and arrows the band shows now. */
function GhostGroup({ group: g }: { group: RibbonGroupDef }) {
  const tool = useUi((s) => s.tool);
  const last = usePulldownActive();
  const name = (t: ToolDef) => shownPulldownTool(t, tool, last).label;
  return (
    <div className="group">
      <div className="group-tools">
        {g.tools.map((t) => <span key={t.id} className="tool"><i className="ghost-icon large" /><span>{name(t)}{t.items?.length && !t.split ? <i className="ghost-icon mark" /> : null}</span></span>)}
        {!!g.small?.length && <div className="small-tools">{g.small.map((t) => <span key={t.id} className="tool small"><i className="ghost-icon" /><span>{name(t)}</span>{t.items?.length ? <i className="ghost-icon mark" /> : null}</span>)}</div>}
      </div>
      <div className="group-label">{g.label}</div>
    </div>
  );
}

export function CleanBand({ tab }: { tab: RibbonTabDef }) {
  // A group shown only while something holds (`shown`): drawn again when the preferences change.
  usePrefs();
  const hidden = new Set(useHiddenTools((h) => h.ids));
  const { shown: groups, more: rest } = cleanGroups({ ...tab, groups: tab.groups.filter((g) => g.shown?.() ?? true) }, findTool, hidden);
  const host = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<string>('');
  const key = groups.map((g) => `${g.label}:${g.tools.length + (g.small?.length ?? 0)}`).join();
  const keepLast = endsInModify(groups);
  useLayoutEffect(() => {
    const box = host.current, row = ghosts.current;
    if (!box || !row) return;
    const update = () => {
      const widths = [...row.children].map((c) => (c as HTMLElement).offsetWidth);
      const own = widths.pop() ?? 0;
      // The band's own padding, 6 px a side.
      setFit(fitGroups(widths, box.clientWidth - 14, own, keepLast).map((on) => (on ? '1' : '0')).join(''));
    };
    update();
    // The row changes width when the interface's language or the tools do.
    const ro = new ResizeObserver(update);
    ro.observe(box);
    ro.observe(row);
    return () => ro.disconnect();
  }, [key, keepLast]);
  const on = (i: number) => fit[i] !== '0';
  const open = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 2, [
      ...byLabel([...groups.filter((_, i) => !on(i)), ...rest]).map(entry),
      { label: 'Show or hide this tab’s tools', onSelect: () => { useToolsDialogTab.setState({ tab: tab.id }); useUi.setState({ dialog: 'ribbonTools' }); } },
    ]);
  };
  const moreButton = (
    <button type="button" className="tool band-more" data-testid="band-more" aria-haspopup="menu" onClick={open}>
      <Ellipsis size={22} strokeWidth={1.5} /><span>More<ChevronDown className="pulldown-mark" size={10} strokeWidth={2} aria-hidden /></span>
    </button>
  );
  return (
    <div className="clean-band" ref={host}>
      <Band tab={{ ...tab, groups: groups.filter((_, i) => on(i)) }} icons={false} end={moreButton} />
      <div className="band-ghosts" ref={ghosts} aria-hidden data-i18n-ctx={tab.i18nCtx}>
        {groups.map((g) => <GhostGroup key={g.label} group={g} />)}
        <span className="tool band-more"><i className="ghost-icon large" /><span>More<i className="ghost-icon mark" /></span></span>
      </div>
    </div>
  );
}
