import { Component, computed, signal } from '@angular/core';
import { OX_DOC_TABS_IMPORTS } from 'optimus-ext/doc-tabs';
import { type ReorderMove, applyReorder } from 'optimus-ext/reorder-list';

interface Doc {
  readonly id: string;
  readonly name: string;
  readonly dirty?: boolean;
  readonly closable?: boolean;
}

const DOCS: readonly Doc[] = [
  { id: 'home', name: 'Home', closable: false },
  { id: 'orders', name: 'orders.sql', dirty: true },
  { id: 'users', name: 'users.sql' },
  { id: 'report', name: 'report.sql' },
];

/**
 * Basic
 * A strip of open documents: a dot on unsaved changes, a close button (and middle click) except on a pinned tab, `onClose` to the page.
 */
@Component({
  selector: 'ox-demo-doc-tabs-basic',
  imports: [OX_DOC_TABS_IMPORTS],
  template: `
    <p-tabs [value]="active()" (valueChange)="active.set($any($event))" scrollable [showNavigators]="false" [selectOnFocus]="true">
      <p-tablist oxDocTabs>
        @for (doc of docs(); track doc.id) {
          <p-tab oxDocTab [value]="doc.id" [oxDocTabDirty]="doc.dirty ?? false" [oxDocTabClosable]="doc.closable ?? true" (onClose)="close(doc.id)">
            <span class="ox-doc-tab-label">{{ doc.name }}</span>
          </p-tab>
        }
      </p-tablist>
    </p-tabs>
  `,
})
export class DocTabsBasicDemo {
  readonly docs = signal(DOCS);
  readonly active = signal('orders');

  close(id: string): void {
    this.docs.update((list) => list.filter((doc) => doc.id !== id));
    if (this.active() === id) this.active.set('home');
  }
}

/**
 * Reorder
 * With `cdkDropList`, `oxReorderList` and `cdkDrag` the tabs move by drag or Ctrl+Shift+Left/Right; the page applies the `ReorderMove`.
 */
@Component({
  selector: 'ox-demo-doc-tabs-reorder',
  imports: [OX_DOC_TABS_IMPORTS],
  template: `
    <p-tabs [value]="active()" (valueChange)="active.set($any($event))" scrollable [showNavigators]="false" [selectOnFocus]="true">
      <p-tablist cdkDropList cdkDropListOrientation="horizontal" oxDocTabs [oxReorderList]="ids()" (onReorder)="move($event)">
        @for (doc of docs(); track doc.id) {
          <p-tab cdkDrag cdkDragLockAxis="x" oxDocTab [value]="doc.id" [oxDocTabDirty]="doc.dirty ?? false" [oxDocTabClosable]="doc.closable ?? true">
            <span class="ox-doc-tab-label">{{ doc.name }}</span>
          </p-tab>
        }
      </p-tablist>
    </p-tabs>
  `,
})
export class DocTabsReorderDemo {
  readonly docs = signal(DOCS);
  readonly active = signal('users');
  readonly ids = computed(() => this.docs().map((doc) => doc.id));

  move(move: ReorderMove): void {
    this.docs.update((list) => applyReorder(list, move));
  }
}
