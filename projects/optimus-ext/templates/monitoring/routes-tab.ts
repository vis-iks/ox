import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { OxReorderList, type ReorderMove, applyReorder } from 'optimus-ext/reorder-list';
import { Alerts } from './alerts';
import { Desk } from './desk';
import { LOOK } from './look';
import { MatcherList } from './matcher-list';
import type { Route } from './model';
import { MINUTE } from './noise';
import { RouteDialog } from './route-dialog';
import { routesFor } from './watch';
import { listed, longLength } from './words';

/** Which alerts go to whom, from top to bottom. Try an alert to see where it ends up. */
@Component({
  selector: 'ox-monitoring-routes',
  imports: [Button, CdkDrag, CdkDragHandle, CdkDropList, FormsModule, MatcherList, OxReorderList, RouteDialog, Select],
  template: `
    <div class="line wrap">
      <label for="monitoring-route-try" class="small">Who hears about</label>
      <p-select inputId="monitoring-route-try" size="small" appendTo="body" [showClear]="true" placeholder="Try an alert" optionLabel="name" optionValue="id" [options]="tries()" [ngModel]="tried()" (ngModelChange)="tried.set($event ?? null)" />
      @if (tried()) { <span class="small" role="status">{{ told() }}</span> }
      <span class="grow"></span>
      @if (desk.edits()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="New route" (onClick)="editing.set({ id: '', matchers: [], contact: alerts.contacts()[0].id, goesOn: false, again: 240 })" /> }
    </div>
    <ol class="box" cdkDropList [cdkDropListDisabled]="!desk.edits()" [oxReorderList]="movable()" (onReorder)="move($event)">
      @for (own of alerts.routes(); track own.id) {
        <li cdkDrag [cdkDragDisabled]="$last || !desk.edits()" [attr.tabindex]="$last || !desk.edits() ? null : 0" [attr.data-reorder-label]="nameOf(own)" [class.on]="taken().has(own.id)" [class.off]="tried() && !taken().has(own.id)">
          @if (desk.edits()) { <i [class]="$last ? 'pi' : 'pi pi-bars'" cdkDragHandle aria-hidden="true"></i> }
          <div class="text">
            <ox-monitoring-matchers [matchers]="own.matchers" />
            <span class="to"><i class="pi pi-arrow-right" aria-hidden="true"></i><strong>{{ nameOf(own) }}</strong><span class="muted small">{{ detail(own) }}</span></span>
          </div>
          @if (desk.edits()) {
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change the route to ' + nameOf(own)" title="Change" (onClick)="editing.set(own)" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete the route to ' + nameOf(own)" [title]="$last ? 'The last one takes whatever is left' : 'Delete'" [disabled]="$last" (onClick)="alerts.removeRoute(own.id)" />
          }
        </li>
      }
    </ol>
    <p class="muted small">An alert takes the first route that fits. It looks further only when that route says so.</p>
    <ox-monitoring-route [(route)]="editing" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    label { color: var(--p-text-muted-color); }
    p-select { width: 17rem; max-width: 100%; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; background: var(--p-content-background); color: var(--p-text-color); }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li > .pi { width: 1rem; color: var(--p-text-muted-color); cursor: grab; }
    li:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -2px; box-shadow: var(--p-focus-ring-shadow); }
    .text { display: grid; flex: 1; gap: 0.375rem; min-width: 0; }
    .to { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.5rem; }
    .to i { color: var(--p-text-muted-color); font-size: 0.75rem; }
    .to strong { font-weight: 500; }
    .on { background: color-mix(in srgb, var(--p-primary-color) 12%, var(--p-content-background)); }
    .off { opacity: 0.55; }
    .cdk-drag-placeholder { opacity: 0.4; }
    .cdk-drag-preview { border-radius: var(--p-content-border-radius); box-shadow: 0 0 0 1px var(--p-content-border-color), var(--p-overlay-navigation-shadow); }
  `],
})
export class RoutesTab {
  protected readonly alerts = inject(Alerts);
  protected readonly desk = inject(Desk);
  protected readonly editing = signal<Route | null>(null);
  protected readonly tried = signal<string | null>(null);
  protected readonly tries = computed(() => this.alerts.all().map(({ id, rule, name }) => ({ id, name: name ? `${rule.name}, ${name}` : rule.name })));
  private readonly trying = computed(() => this.alerts.all().find(({ id }) => id === this.tried()));
  /** The routes that the tried alert takes. */
  protected readonly taken = computed(() => new Set(this.trying() ? routesFor(this.trying()!.labels, this.alerts.routes()).map(({ id }) => id) : []));
  protected readonly told = computed(() => (this.trying() ? listed(this.alerts.toldAbout(this.trying()!).map(({ name }) => name)) || 'Nobody' : ''));
  /** The last one stays last. */
  protected readonly movable = computed(() => this.alerts.routes().slice(0, -1).map(({ id }) => id));

  protected nameOf(own: Route): string {
    return this.alerts.contact(own.contact)?.name ?? 'Nobody';
  }
  protected detail({ again, goesOn }: Route): string {
    return `Again after ${longLength(again * MINUTE)}${goesOn ? ', and looks further' : ''}`;
  }
  protected move(event: ReorderMove): void {
    this.alerts.orderRoutes(applyReorder(this.movable().map((id) => ({ id })), event).map(({ id }) => id));
  }
}
