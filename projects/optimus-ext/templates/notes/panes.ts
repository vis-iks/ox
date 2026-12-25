import type { Layout, Pane, Side, Split, Tab, View } from './model';

/** Where a pane or the line between two stands, in parts of the whole, from 0 to 1. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
export interface PlacedPane { readonly pane: Pane; readonly box: Box }
export interface PlacedSplit { readonly split: Split; readonly box: Box }

let made = 0;
export const newId = (kind: string): string => `${kind}-${Date.now().toString(36)}-${++made}`;
export const newTab = (view: View = { kind: 'empty' }, more: Partial<Tab> = {}): Tab => ({ id: newId('tab'), view, mode: 'write', pinned: false, past: [], next: [], ...more });
export const newPane = (tabs: readonly Tab[] = [newTab()]): Pane => ({ kind: 'pane', id: newId('pane'), tabs, active: tabs[0].id });

export const panesOf = (layout: Layout): readonly Pane[] => (layout.kind === 'pane' ? [layout] : [...panesOf(layout.first), ...panesOf(layout.second)]);
export const tabOf = (pane: Pane): Tab => pane.tabs.find(({ id }) => id === pane.active) ?? pane.tabs[0];
export const paneWith = (layout: Layout, tab: string): Pane | undefined => panesOf(layout).find(({ tabs }) => tabs.some(({ id }) => id === tab));
export const sameView = (a: View, b: View): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Every pane and every line between two, with its place. They are drawn beside each other and not in each other, so a pane keeps what is in it when another one is split off. */
export function placeAll(layout: Layout, box: Box = { x: 0, y: 0, width: 1, height: 1 }): { readonly panes: readonly PlacedPane[]; readonly splits: readonly PlacedSplit[] } {
  if (layout.kind === 'pane') return { panes: [{ pane: layout, box }], splits: [] };
  const { way, share } = layout;
  const row = way === 'row';
  const first = placeAll(layout.first, row ? { ...box, width: box.width * share } : { ...box, height: box.height * share });
  const second = placeAll(layout.second, row ? { ...box, x: box.x + box.width * share, width: box.width * (1 - share) } : { ...box, y: box.y + box.height * share, height: box.height * (1 - share) });
  return { panes: [...first.panes, ...second.panes], splits: [{ split: layout, box }, ...first.splits, ...second.splits] };
}

/** Changes one pane or split wherever it is. `null` takes a pane away, and its neighbour gets the room. */
export function change(layout: Layout, id: string, how: (own: Layout) => Layout | null): Layout | null {
  if (layout.id === id) return how(layout);
  if (layout.kind === 'pane') return layout;
  const first = change(layout.first, id, how);
  const second = change(layout.second, id, how);
  if (!first || !second) return first ?? second;
  return first === layout.first && second === layout.second ? layout : { ...layout, first, second };
}
/** The layout always has a pane: the last one gets an empty tab. */
export const changePane = (layout: Layout, id: string, how: (own: Pane) => Pane | null): Layout => change(layout, id, (own) => (own.kind === 'pane' ? how(own) : own)) ?? newPane();
export function changeTab(layout: Layout, id: string, how: (own: Tab) => Tab): Layout {
  const pane = paneWith(layout, id);
  return pane ? changePane(layout, pane.id, (own) => ({ ...own, tabs: own.tabs.map((tab) => (tab.id === id ? how(tab) : tab)) })) : layout;
}

/** Goes to a view in the same tab; Back returns to the one before. */
export function visit(tab: Tab, view: View): Tab {
  if (sameView(tab.view, view)) return tab;
  return { ...tab, view, past: tab.view.kind === 'empty' ? tab.past : [...tab.past, tab.view].slice(-50), next: [] };
}
export function back(tab: Tab): Tab {
  const view = tab.past.at(-1);
  return view ? { ...tab, view, past: tab.past.slice(0, -1), next: [...tab.next, tab.view] } : tab;
}
export function forward(tab: Tab): Tab {
  const view = tab.next.at(-1);
  return view ? { ...tab, view, next: tab.next.slice(0, -1), past: [...tab.past, tab.view] } : tab;
}

/** Puts a tab in a pane, after the one that shows or at a place, and shows it. */
export function addTab(layout: Layout, pane: string, tab: Tab, at?: number, show = true): Layout {
  return changePane(layout, pane, (own) => {
    const place = at ?? own.tabs.findIndex(({ id }) => id === own.active) + 1;
    return { ...own, tabs: [...own.tabs.slice(0, place), tab, ...own.tabs.slice(place)], active: show ? tab.id : own.active };
  });
}
/** Closes a tab; the one beside it shows. A pane without tabs goes away. */
export function closeTab(layout: Layout, id: string): Layout {
  const pane = paneWith(layout, id);
  if (!pane) return layout;
  return changePane(layout, pane.id, (own) => {
    const at = own.tabs.findIndex((tab) => tab.id === id);
    const tabs = own.tabs.filter((tab) => tab.id !== id);
    return tabs.length ? { ...own, tabs, active: own.active === id ? tabs[Math.min(at, tabs.length - 1)].id : own.active } : null;
  });
}
/** Puts a new pane with this tab beside another one. */
export function splitOff(layout: Layout, pane: string, tab: Tab, side: Side): Layout {
  const way = side === 'left' || side === 'right' ? 'row' : 'column';
  const added = newPane([tab]);
  return change(layout, pane, (own) => {
    const [first, second] = side === 'left' || side === 'top' ? [added, own] : [own, added];
    return { kind: 'split', id: newId('split'), way, share: 0.5, first, second };
  })!;
}
/** Takes a tab to another pane, or to a place in its own. */
export function moveTab(layout: Layout, id: string, to: string, at: number): Layout {
  const from = paneWith(layout, id);
  const tab = from?.tabs.find((own) => own.id === id);
  if (!from || !tab) return layout;
  if (from.id !== to) return addTab(closeTab(layout, id), to, tab, at);
  const rest = from.tabs.filter((own) => own.id !== id);
  return changePane(layout, to, (own) => ({ ...own, tabs: [...rest.slice(0, at), tab, ...rest.slice(at)], active: id }));
}
/** Without the files that are gone. A tab goes back to what it showed before, or closes. */
export function without(layout: Layout, files: ReadonlySet<string>): Layout {
  const gone = (view: View) => (view.kind === 'file' && files.has(view.file)) || (view.kind === 'graph' && !!view.around && files.has(view.around));
  let next = layout;
  for (const tab of panesOf(layout).flatMap(({ tabs }) => tabs)) {
    const past = tab.past.filter((view) => !gone(view));
    const kept = { ...tab, past, next: tab.next.filter((view) => !gone(view)) };
    if (!gone(tab.view)) next = changeTab(next, tab.id, () => kept);
    else if (past.length) next = changeTab(next, tab.id, () => ({ ...kept, view: past.at(-1)!, past: past.slice(0, -1) }));
    else next = closeTab(next, tab.id);
  }
  return next;
}
