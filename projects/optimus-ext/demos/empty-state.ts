import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState, OxEmptyStateContent } from 'optimus-ext/empty-state';

/**
 * Basic
 * What a list shows instead of its rows: `no-results` explains and offers *Clear filters* through `onAction`.
 */
@Component({
  selector: 'ox-demo-empty-state-basic',
  imports: [OxEmptyState],
  template: `
    <ox-empty-state kind="no-results" (onAction)="cleared.set(cleared() + 1)" />
    <p>Cleared {{ cleared() }} times</p>
  `,
})
export class EmptyStateBasicDemo {
  readonly cleared = signal(0);
}

/**
 * Kinds and texts
 * `kind` picks the icon, words and action; `title`, `text`, `icon` and `actionLabel` replace the defaults, and `compact` fits a narrow panel.
 */
@Component({
  selector: 'ox-demo-empty-state-kinds',
  imports: [OxEmptyState],
  template: `
    <ox-empty-state kind="error" text="The mail could not be loaded." actionLabel="Try again" />
    <ox-empty-state kind="empty" title="No incidents in this range" icon="pi pi-bell" />
    <ox-empty-state kind="offline" [compact]="true" [showActionButton]="false" />
  `,
})
export class EmptyStateKindsDemo {}

/**
 * Loading
 * A skeleton of `lines`, or of a table with `columns`, or a `spinner`; it appears only after `delay` ms so a quick answer never flashes it.
 */
@Component({
  selector: 'ox-demo-empty-state-loading',
  imports: [OxEmptyState],
  template: `
    <ox-empty-state kind="loading" [delay]="0" [lines]="3" />
    <ox-empty-state kind="loading" [delay]="0" loadingShape="table" [lines]="3" [columns]="4" />
  `,
})
export class EmptyStateLoadingDemo {}

/**
 * Template
 * `oxEmptyStateContent` draws one state your way; it gets the resolved texts and `state.act()` for the action.
 */
@Component({
  selector: 'ox-demo-empty-state-template',
  imports: [Button, OxEmptyState, OxEmptyStateContent],
  template: `
    <ox-empty-state kind="error" text="The mail could not be loaded.">
      <ng-template oxEmptyStateContent let-state>
        <p>
          <strong>{{ state.title }}</strong> {{ state.text }}
        </p>
        <p-button size="small" severity="secondary" [label]="state.actionLabel ?? ''" (onClick)="state.act()" />
      </ng-template>
    </ox-empty-state>
  `,
})
export class EmptyStateTemplateDemo {}
