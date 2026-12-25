import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Popover } from '@openng/optimus-ui/popover';
import { OX_CONTEXT_MENU_IMPORTS } from 'optimus-ext/context-menu';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { Acts } from './acts';
import { BulkBar } from './bulk-bar';
import { Filters, ORDERS } from './filters';
import { Frame } from './frame';
import { LOOK } from './look';
import type { Item } from './model';
import { Act } from './parts';
import { BIN_DAYS, Safe } from './safe';
import { VaultRow } from './vault-row';
import { VaultSide } from './vault-side';

/** The list: search it, put it in another order, tick a few, or walk through it with the arrow keys. */
@Component({
  selector: 'ox-passwords-list',
  imports: [Act, BulkBar, Button, FormsModule, IconField, InputIcon, InputText, Menu, OX_CONTEXT_MENU_IMPORTS, OxEmptyState, OxFocusBack, Popover, VaultRow, VaultSide],
  template: `
    <header>
      <div class="line">
        <h2 class="grow line"><span class="cut">{{ filters.title() }}</span><span class="muted number many">{{ filters.shown().length }}</span></h2>
        <p-button class="parts" size="small" severity="secondary" [outlined]="true" icon="pi pi-filter" label="Show" ariaLabel="Show another part of the vault" (onClick)="side.toggle($event)" />
        <ox-passwords-act icon="pi pi-sort-alt" [label]="'Order: ' + orderName()" (press)="orders.toggle($event)" />
      </div>
      <p-iconfield><p-inputicon styleClass="pi pi-search" /><input pInputText fluid type="search" placeholder="Search" aria-label="Search in this list" [ngModel]="filters.search()" (ngModelChange)="filters.search.set($event)" (keydown)="fromSearch($event)" /></p-iconfield>
      @if (filters.inBin() && filters.shown().length) { <div class="line small muted"><span class="grow">Everything here is deleted for good after {{ binDays }} days.</span><p-button size="small" severity="danger" [text]="true" label="Empty the bin" (onClick)="empty()" /></div> }
    </header>
    <ul #list (keydown)="walk($event)" [attr.aria-label]="filters.title()">
      @for (item of filters.shown(); track item.id) {
        <li [oxContextMenuTrigger]="menu" (contextmenu)="about.set(item)" (keydown)="about.set(item)" draggable="true" (dragstart)="lift($event, item)" (dragend)="filters.dragging.set([])"><ox-passwords-row [item]="item" [open]="item.id === frame.place().item" /></li>
      }
    </ul>
    @if (!filters.shown().length) {
      @if (filters.search()) { <ox-empty-state kind="no-results" title="Nothing found" [text]="'Nothing here has “' + filters.search() + '” in it. Passwords are not searched.'" actionLabel="Search everything" (onAction)="everywhere()" /> }
      @else { <ox-empty-state kind="empty" [title]="filters.inBin() ? 'The bin is empty' : 'Nothing here yet'" [icon]="filters.inBin() ? 'pi pi-trash' : 'pi pi-inbox'" [showActionButton]="!filters.inBin()" actionLabel="Add something" (onAction)="add()" /> }
    }
    <ox-passwords-bulk />
    <p-contextmenu #menu appendTo="body" [model]="items()" />
    <p-menu #orders appendTo="body" [popup]="true" [model]="orderItems()" />
    <p-popover #side appendTo="body" ariaLabel="Parts of the vault" [focusOnShow]="false" (onShow)="toParts()"><ox-passwords-side #parts class="popup" (chosen)="side.hide()" /></p-popover>
  `,
  styles: [LOOK, `
    :host { position: relative; display: flex; flex-direction: column; min-height: 0; }
    header { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.625rem; padding: 0.875rem 0.75rem 0.625rem 1rem; }
    h2 { font-size: 1.125rem; }
    .many { font-weight: 400; font-size: 0.875rem; }
    ul { flex: 1; min-height: 0; padding: 0.25rem 0.5rem 5rem; overflow-y: auto; }
    ul:empty { display: none; }
    li { border-radius: var(--p-content-border-radius); }
    li + li { margin-top: 2px; }
    ox-empty-state { flex: 1; }
    .popup { display: block; width: 15rem; max-height: min(34rem, 70vh); margin: -0.75rem; overflow-y: auto; }
  `],
})
export class VaultList {
  private readonly acts = inject(Acts);
  protected readonly filters = inject(Filters);
  protected readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  protected readonly binDays = BIN_DAYS;
  /** The row the menu is about. */
  protected readonly about = signal<Item | null>(null);
  private readonly partList = viewChild<unknown, ElementRef<HTMLElement>>('parts', { read: ElementRef });
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  /** The library would begin at the first button of the pop-up, which is halfway down. */
  protected toParts(): void {
    this.partList()?.nativeElement.querySelector<HTMLElement>('[aria-current]')?.focus();
  }
  protected readonly items = computed<MenuItem[]>(() => (this.about() ? this.acts.menu(this.about()!) : []));
  protected readonly orderName = computed(() => ORDERS.find(({ id }) => id === this.filters.order())!.name.toLowerCase());
  protected readonly orderItems = computed<MenuItem[]>(() => ORDERS.map(({ id, name }) => ({ label: name, icon: id === this.filters.order() ? 'pi pi-check' : 'pi', command: () => this.filters.order.set(id) })));

  constructor() {
    // The open one stays in sight, also when the keyboard walks on to the next.
    afterRenderEffect(() => {
      if (this.frame.place().item) this.list().nativeElement.querySelector('.open')?.scrollIntoView({ block: 'nearest' });
    });
  }

  protected add(): void {
    this.frame.editing.set({ kind: this.filters.kind(), start: this.filters.here() });
  }
  protected everywhere(): void {
    this.frame.see('all');
  }
  protected empty(): void {
    this.frame.close();
    this.safe.destroy(this.safe.bin().map(({ id }) => id));
  }
  /** Lifts everything that is ticked, or only this one. */
  protected lift(event: DragEvent, item: Item): void {
    const picked = this.filters.picked();
    this.filters.dragging.set(picked.includes(item.id) ? picked : [item.id]);
    event.dataTransfer?.setData('text/plain', item.name);
  }

  private links(): HTMLElement[] {
    return [...this.list().nativeElement.querySelectorAll<HTMLElement>('ox-passwords-row > a')];
  }
  protected fromSearch(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') this.links()[0]?.focus();
    else if (event.key === 'Enter') this.links()[0]?.click();
    else if (event.key === 'Escape' && this.filters.search()) this.filters.search.set('');
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
  protected walk(event: KeyboardEvent): void {
    const links = this.links();
    const at = links.indexOf(document.activeElement as HTMLElement);
    if (at < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: links.length - 1 }[event.key];
    if (event.key === ' ') this.filters.pick(this.filters.shown()[at].id, event.shiftKey);
    else if (next === undefined || !links[next]) return;
    else links[next].focus();
    event.preventDefault();
  }
}
