import { Component, ElementRef, afterRenderEffect, computed, inject, viewChild } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Frame } from './frame';
import { ItemView } from './item-view';
import { Safe } from './safe';
import { VaultList } from './vault-list';
import { VaultSide } from './vault-side';

/** Everything you keep: its parts, the list, and the one that is open. A narrow page leaves the parts out, a phone shows the list or the item. */
@Component({
  selector: 'ox-passwords-vault',
  imports: [ItemView, OxEmptyState, VaultList, VaultSide],
  template: `
    <ox-passwords-side class="side" />
    <ox-passwords-list class="list" />
    <section #pane class="item" [attr.aria-label]="item()?.name ?? 'Nothing open'">
      @if (item(); as own) { <ox-passwords-item [item]="own" /> }
      @else { <ox-empty-state kind="empty" title="Nothing open" icon="pi pi-lock" text="Choose something in the list to see it here." /> }
    </section>
  `,
  styles: `
    :host { display: grid; grid-template: minmax(0, 1fr) / 14.5rem 22rem minmax(0, 1fr); height: 100%; min-height: 0; }
    :host > * { min-width: 0; min-height: 0; }
    .side { overflow-y: auto; border-inline-end: 1px solid var(--p-content-border-color); }
    .list { border-inline-end: 1px solid var(--p-content-border-color); }
    .list ::ng-deep .parts { display: none; }
    .item { container-type: inline-size; display: grid; align-items: start; overflow-y: auto; }
    ox-empty-state { align-self: center; }
    @container ox-passwords (max-width: 66rem) { :host { grid-template-columns: 20rem minmax(0, 1fr); } .side { display: none; } .list ::ng-deep .parts { display: block; } }
    @container ox-passwords (max-width: 44rem) { :host { grid-template-columns: minmax(0, 1fr); } .list { border: 0; } :host(:not(.open)) .item, :host(.open) .list { display: none; } }
  `,
  host: { '[class.open]': '!!item()' },
})
export class VaultPage {
  private readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  protected readonly item = computed(() => this.safe.item(this.frame.place().item));
  /** The open one, for the keys. */
  readonly view = viewChild(ItemView);
  private readonly pane = viewChild.required<ElementRef<HTMLElement>>('pane');

  constructor() {
    // Another item starts at its top.
    afterRenderEffect(() => {
      if (this.frame.place().item) this.pane().nativeElement.scrollTop = 0;
    });
  }
}
