import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Alerts } from './alerts';
import { Boards } from './boards';
import { Clock } from './clock';
import { Current } from './current';
import { Desk } from './desk';
import { spread } from './grid';
import type { Page } from './model';
import { PanelActions } from './panel-actions';
import { HERE } from './words';

export const PAGES: readonly { readonly id: Page; readonly name: string; readonly icon: string; readonly key: string }[] = [
  { id: 'boards', name: 'Dashboards', icon: 'pi pi-th-large', key: 'd' },
  { id: 'explore', name: 'Explore', icon: 'pi pi-compass', key: 'e' },
  { id: 'alerts', name: 'Alerts', icon: 'pi pi-bell', key: 'a' },
  { id: 'sources', name: 'Data sources', icon: 'pi pi-database', key: 's' },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['/'], label: 'Search on this page' },
  ...PAGES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'Time', keys: ['T', '←'], label: 'Earlier' },
  { group: 'Time', keys: ['T', '→'], label: 'Later' },
  { group: 'Time', keys: ['T', 'Z'], label: 'Show more time' },
  { group: 'Time', keys: ['T', 'B'], label: 'Back to the time before' },
  { group: 'Time', keys: ['R'], label: 'Refresh' },
  { group: 'On a dashboard', keys: ['C'], label: 'Change it' },
  { group: 'On a dashboard', keys: ['Mod', 'S'], label: 'Save' },
  { group: 'On a dashboard', keys: ['F'], label: 'Star' },
  { group: 'On a dashboard', keys: ['W'], label: 'Show it on the wall' },
  { group: 'With the pointer on a panel', keys: ['V'], label: 'Full screen' },
  { group: 'With the pointer on a panel', keys: ['E'], label: 'Edit' },
  { group: 'With the pointer on a panel', keys: ['X'], label: 'Explore' },
  { group: 'With the pointer on a panel', keys: ['I'], label: 'Show the numbers' },
  { group: 'With the pointer on a panel', keys: ['P'], label: 'Share' },
  { group: 'On a chart', keys: ['←'], label: 'One moment back' },
  { group: 'On a chart', keys: ['+'], label: 'Look closer' },
  { group: 'On a chart', keys: ['Enter'], label: 'Keep the card open' },
];

/** The search over dashboards, panels, rules, pages and what you can do. */
@Component({
  selector: 'ox-monitoring-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Search or go to" [(visible)]="desk.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  protected readonly desk = inject(Desk);
  private readonly actions = inject(PanelActions);
  private readonly alerts = inject(Alerts);
  private readonly boards = inject(Boards);
  private readonly clock = inject(Clock);
  private readonly current = inject(Current);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.desk.searching()) return [];
    const [edits, open] = [this.desk.edits(), this.current.board()];
    return [
      { id: 'boards', label: 'Dashboards', items: this.boards.all().map(({ id, title, folder, tags }) => ({ id: `board:${id}`, label: title, detail: this.boards.folder(folder).name, icon: 'pi pi-th-large', keywords: tags })) },
      ...(open ? [{ id: 'panels', label: `On ${open.title}`, items: open.sections.flatMap(({ panels }) => spread(panels, this.current.values())).filter(({ panel }) => panel.title).map((shown) => ({ id: `panel:${shown.key}`, label: this.actions.titleOf(shown), icon: 'pi pi-chart-line' })) }] : []),
      {
        id: 'do', label: 'Do', items: [
          ...(edits ? [{ id: 'new:board', label: 'New dashboard', icon: 'pi pi-plus' }, { id: 'new:rule', label: 'New alert rule', icon: 'pi pi-bell' }, { id: 'new:silence', label: 'New silence', icon: 'pi pi-bell-slash' }] : []),
          ...(open ? [{ id: 'wall:', label: 'Show on the wall', icon: 'pi pi-desktop' }] : []),
          { id: 'zone:', label: this.clock.zone() === 'UTC' ? 'Show times of this computer' : 'Show times in UTC', icon: 'pi pi-globe' },
        ],
      },
      { id: 'pages', label: 'Go to', items: PAGES.filter(({ id }) => this.desk.sees(id)).map(({ id, name, icon }) => ({ id: `page:${id}`, label: name, icon })) },
      { id: 'rules', label: 'Alert rules', items: this.alerts.rules().map(({ id, name, folder }) => ({ id: `rule:${id}`, label: name, detail: this.boards.folder(folder).name, icon: 'pi pi-bell' })) },
    ];
  });

  protected run(id: string): void {
    const [way, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    switch (way) {
      case 'board': return this.desk.open(value);
      case 'panel': return this.desk.go({ page: 'boards', board: this.current.id()!, panel: value, view: 'full' });
      case 'page': return this.desk.show(value as Page);
      case 'rule': return this.desk.go({ page: 'alerts', tab: 'rules', rule: value });
      case 'zone': return this.clock.setZone(this.clock.zone() === 'UTC' ? HERE : 'UTC');
      case 'wall': return this.desk.playing.set({ playlist: null, at: 0, paused: false });
      default:
        if (value === 'board') this.desk.adding.set('');
        else if (value === 'rule') this.alerts.editing.set({});
        else this.alerts.silencing.set({});
    }
  }
}

/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !(event.key === 'Escape' && document.querySelector('.p-dialog-mask')) && !isTypingTarget(event.target) && !(event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu], [role=grid]');
}
