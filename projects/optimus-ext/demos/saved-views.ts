import { Component, signal } from '@angular/core';
import { OxSavedViews, type SavedView, type SavedViewRename } from 'optimus-ext/saved-views';

interface Filters {
  readonly status: string;
}

/**
 * Basic
 * The page keeps the views; the picker only reports what the person asked for: pick, save as, rename, delete, restore.
 */
@Component({
  selector: 'ox-demo-saved-views-basic',
  imports: [OxSavedViews],
  template: `
    <ox-saved-views
      [views]="views()"
      [activeId]="activeId()"
      (onSelect)="activeId.set($event.id)"
      (onSave)="save($event)"
      (onRename)="rename($event)"
      (onDelete)="remove($event)"
      (onRestore)="activeId.set('all')"
    />
  `,
})
export class SavedViewsBasicDemo {
  readonly views = signal<readonly SavedView<Filters>[]>([
    { id: 'all', name: 'All tickets', state: { status: '' }, builtIn: true },
    { id: 'open', name: 'My open tickets', state: { status: 'open' } },
  ]);
  readonly activeId = signal<string | null>('all');

  save(name: string): void {
    const view: SavedView<Filters> = { id: `view-${this.views().length + 1}`, name, state: { status: 'open' } };
    this.views.update((views) => [...views, view]);
    this.activeId.set(view.id);
  }

  rename(change: SavedViewRename): void {
    this.views.update((views) => views.map((view) => (view.id === change.id ? { ...view, name: change.name } : view)));
  }

  remove(id: string): void {
    this.views.update((views) => views.filter((view) => view.id !== id));
    if (this.activeId() === id) this.activeId.set('all');
  }
}

/**
 * Modified
 * `modified` marks the button when the page's filters have moved away from the active view.
 */
@Component({
  selector: 'ox-demo-saved-views-modified',
  imports: [OxSavedViews],
  template: `<ox-saved-views [views]="views" activeId="open" modified />`,
})
export class SavedViewsModifiedDemo {
  readonly views: readonly SavedView<Filters>[] = [
    { id: 'all', name: 'All tickets', state: { status: '' }, builtIn: true },
    { id: 'open', name: 'My open tickets', state: { status: 'open' } },
  ];
}
