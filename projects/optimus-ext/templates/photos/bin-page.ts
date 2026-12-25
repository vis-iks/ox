import { Component, computed, inject } from '@angular/core';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { injectScreen } from 'optimus-ext/app-shell';
import { PhotoGrid } from './grid';
import { BIN_DAYS, Library } from './library';
import { FILLED, LOOK } from './look';
import type { Photo } from './model';
import { Nothing } from './nothing';
import { count, size, sum } from './words';

/** What was deleted, and how many days it is still there. */
@Component({
  selector: 'ox-photos-bin',
  imports: [Button, Nothing, PhotoGrid],
  template: `
    @if (photos().length) { <div class="head"><p class="muted grow">Photos stay here for {{ days }} days. {{ much() }}.</p><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-undo" label="Put all back" (onClick)="library.restore(ids())" /><p-button size="small" severity="danger" [outlined]="true" icon="pi pi-trash" label="Empty the bin" (onClick)="empty()" /></div> }
    <ox-photos-grid name="Bin" groupBy="none" [rowHeight]="phone() ? 250 : 190" [photos]="photos()">
      <ng-template #over let-photo><span class="left" [class.soon]="library.left(photo) < 4">{{ left(photo) }}</span></ng-template>
      <ox-photos-nothing empty icon="pi pi-trash" title="The bin is empty" [text]="'What you delete stays here for ' + days + ' days.'" />
    </ox-photos-grid>
  `,
  styles: [LOOK, FILLED, `
    .left { position: absolute; inset: auto 0.375rem 0.375rem auto; padding: 0 0.5rem; border-radius: 1rem; background: rgb(0 0 0 / 0.66); color: #fff; font-size: 0.75rem; line-height: 1.375rem; white-space: nowrap; }
    .soon { background: var(--p-red-600); }
  `],
})
export class BinPage {
  protected readonly library = inject(Library);
  private readonly ask = inject(ConfirmationService);
  protected readonly phone = injectScreen().phone;
  protected readonly days = BIN_DAYS;
  protected readonly photos = this.library.bin;
  protected readonly ids = computed(() => this.photos().map(({ id }) => id));
  protected readonly much = computed(() => `${count(this.photos().length, 'photo')}, ${size(sum(this.photos().map(({ bytes }) => bytes)))}`);
  protected readonly left = (photo: Photo): string => { const days = this.library.left(photo); return days ? count(days, 'day') : 'Today'; };

  protected empty(): void {
    this.ask.confirm({
      header: 'Empty the bin?', message: `${this.much()} deleted for good. This cannot be undone.`,
      acceptButtonProps: { label: 'Empty the bin', severity: 'danger' }, rejectButtonProps: { label: 'Cancel', severity: 'secondary', text: true },
      accept: () => this.library.erase(this.ids()),
    });
  }
}
