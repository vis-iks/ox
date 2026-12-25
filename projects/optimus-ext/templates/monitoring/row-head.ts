import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import type { MenuItem } from '@openng/optimus-ui/api';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { Current } from './current';
import type { Section } from './model';
import { titled } from './variables';
import { count } from './words';

/** The name of a row of panels. Press it to fold the row; while you change the dashboard you can rename and move it. */
@Component({
  selector: 'ox-monitoring-row-head',
  imports: [Button, Menu, OxInlineEdit],
  template: `
    @let own = section();
    <h2>
      @if (own.title) { <button type="button" class="fold" [attr.aria-expanded]="!folded()" [attr.aria-label]="current.editing() ? (folded() ? 'Open ' : 'Fold ') + own.title : null" (click)="current.fold(own.id, !folded())"><i [class]="folded() ? 'pi pi-chevron-right' : 'pi pi-chevron-down'" aria-hidden="true"></i>@if (!current.editing()) { <span>{{ title() }}</span> }</button> }
      @if (current.editing()) { <ox-inline-edit ariaLabel="Name of the row" [value]="own.title" [display]="own.title || 'Row without a name'" (onCommit)="$event && current.section(own.id, { title: '' + $event })" /> }
    </h2>
    @if (folded()) { <span class="many">{{ many() }}</span> }
    <span class="line"></span>
    @if (current.editing()) {
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'Menu of the row ' + (own.title || 'without a name')" (onClick)="menu.toggle($event)" />
      <p-menu #menu [popup]="true" appendTo="body" [model]="items()" />
    }
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 0.5rem; min-width: 0; min-height: 2.25rem; }
    h2 { display: flex; align-items: center; min-width: 0; margin: 0; font-size: 0.9375rem; font-weight: 600; }
    .fold { display: inline-flex; align-items: center; gap: 0.5rem; min-width: 0; padding: 0.25rem 0.375rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; outline-color: transparent; }
    .fold:hover { background: var(--p-content-hover-background); }
    .fold:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); box-shadow: var(--p-focus-ring-shadow); }
    .fold i { color: var(--p-text-muted-color); font-size: 0.75rem; }
    ox-inline-edit { min-width: 0; }
    .many { color: var(--p-text-muted-color); font-size: 0.8125rem; white-space: nowrap; }
    .line { flex: 1; height: 1px; background: var(--p-content-border-color); }
    p-menu { display: contents; }
  `,
})
export class RowHead {
  protected readonly current = inject(Current);
  readonly section = input.required<Section>();
  protected readonly folded = computed(() => this.current.isFolded(this.section()));
  protected readonly title = computed(() => titled(this.section().title, this.current.values()));
  protected readonly many = computed(() => count(this.section().panels.length, 'panel'));
  protected readonly items = computed<MenuItem[]>(() => {
    const { id, panels } = this.section();
    const all = this.current.board()?.sections ?? [];
    const at = all.findIndex((own) => own.id === id);
    return [
      { label: 'Add a panel', icon: 'pi pi-plus', command: () => { this.current.fold(id, false); this.current.addPanel('lines', id); } },
      { label: 'Up', icon: 'pi pi-arrow-up', disabled: at < 1, command: () => this.current.moveRow(id, -1) },
      { label: 'Down', icon: 'pi pi-arrow-down', disabled: at === all.length - 1, command: () => this.current.moveRow(id, 1) },
      { separator: true },
      ...(panels.length ? [{ label: 'Remove, keep the panels', icon: 'pi pi-minus', command: () => this.current.removeRow(id, false) }] : []),
      { label: panels.length ? 'Remove with its panels' : 'Remove', icon: 'pi pi-trash', command: () => this.current.removeRow(id, true) },
    ];
  });
}
