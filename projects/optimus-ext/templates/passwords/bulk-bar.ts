import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { Acts } from './acts';
import { Filters } from './filters';
import { Frame } from './frame';
import { Safe } from './safe';

/** What you can do with everything you ticked. */
@Component({
  selector: 'ox-passwords-bulk',
  imports: [Button, OxSelectionBar],
  template: `
    <ox-selection-bar floating clearLabel="Clear" [regionLabel]="filters.picked().length + ' ticked'" [count]="filters.picked().length" [countLabel]="'' + filters.picked().length" (onClear)="filters.picked.set([])">
      @if (filters.inBin()) {
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-undo" ariaLabel="Put back" title="Put back" (onClick)="restore()" />
        <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" ariaLabel="Delete for good" title="Delete for good" (onClick)="destroy()" />
      } @else {
        <p-button size="small" severity="secondary" [text]="true" [icon]="starred() ? 'pi pi-star-fill' : 'pi pi-star'" [ariaLabel]="starred() ? 'Take off favourites' : 'Add to favourites'" [title]="starred() ? 'Take off favourites' : 'Add to favourites'" (onClick)="safe.star(filters.picked(), !starred())" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-clone" ariaLabel="Make copies" title="Make copies" (onClick)="copy()" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-folder" ariaLabel="Move" title="Move" (onClick)="frame.moving.set(filters.picked())" />
        <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" ariaLabel="Move to the bin" title="Move to the bin" (onClick)="remove()" />
      }
    </ox-selection-bar>
  `,
})
export class BulkBar {
  private readonly acts = inject(Acts);
  protected readonly filters = inject(Filters);
  protected readonly frame = inject(Frame);
  protected readonly safe = inject(Safe);
  protected readonly starred = computed(() => this.filters.picked().every((id) => this.safe.item(id)?.favourite));

  protected copy(): void {
    // What asks for the main password again is not copied along with the rest: open that one first.
    const ids = this.filters.picked().filter((id) => !this.safe.item(id)?.again);
    if (ids.length) this.safe.copy(ids);
    else this.frame.say('These ask for the main password. Open them to copy them');
    this.filters.picked.set([]);
  }
  protected remove(): void {
    this.acts.remove(this.filters.picked());
    this.filters.picked.set([]);
  }
  protected restore(): void {
    this.safe.restore(this.filters.picked());
    this.filters.picked.set([]);
  }
  protected destroy(): void {
    this.safe.destroy(this.filters.picked());
    this.filters.picked.set([]);
  }
}
