import { Component, computed, inject, linkedSignal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Desk } from './desk';
import { LOOK } from './look';
import { Pages } from './pages';
import { Shelf } from './shelf';
import { UnderSelect } from './under-select';
import { count } from './words';

/** Gives pages another place. What is under them comes along, and links to them keep working. */
@Component({
  selector: 'ox-wiki-move',
  imports: [Button, Dialog, UnderSelect],
  template: `
    <p-dialog modal closeAriaLabel="Close" [draggable]="false" [header]="title()" [visible]="ids().length > 0" (visibleChange)="$event || desk.moving.set([])" [style]="{ width: 'min(32rem, 94vw)' }">
      @if (ids().length) { <div class="stack"><ox-wiki-under key="move" [moving]="ids()" [(space)]="space" [(under)]="under" /><p class="muted small">{{ along() }} Links keep working.</p></div> }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.moving.set([])" /><p-button label="Move" [disabled]="same()" (onClick)="move()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class MoveDialog {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly shelf = inject(Shelf);
  protected readonly ids = this.desk.moving.asReadonly();
  private readonly first = computed(() => this.pages.doc(this.ids()[0]));
  protected readonly title = computed(() => (this.ids().length > 1 ? `Move ${count(this.ids().length, 'page')}` : `Move ${this.first()?.title ?? ''}`));
  protected readonly space = linkedSignal(() => this.first()?.space ?? '');
  protected readonly under = linkedSignal<string | null>(() => this.first()?.under ?? null);
  protected readonly same = computed(() => this.ids().every((id) => this.pages.doc(id)?.space === this.space() && this.pages.doc(id)?.under === this.under()) || !this.shelf.takes(this.ids(), this.space(), this.under()));
  protected readonly along = computed(() => {
    const below = new Set(this.ids().flatMap((id) => this.pages.branch(id).map((own) => own.id))).size - this.ids().length;
    return below > 0 ? `${count(below, 'page')} under it ${below === 1 ? 'comes' : 'come'} along.` : '';
  });

  protected move(): void {
    const [ids, space, under] = [this.ids(), this.space(), this.under()];
    this.desk.moving.set([]);
    this.shelf.move(ids, space, under);
  }
}
