import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxReorderList, type ReorderMove, applyReorder } from 'optimus-ext/reorder-list';
import { Boards } from './boards';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Playlist } from './model';
import { newId } from './words';

const NEW: Playlist = { id: '', name: '', boards: [], seconds: 30 };

/** Which dashboards follow each other, in what order, and how long each stays. */
@Component({
  selector: 'ox-monitoring-playlist',
  imports: [Button, CdkDrag, CdkDragHandle, CdkDropList, DIALOG, FormsModule, InputNumber, InputText, OxItemPicker, OxReorderList],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="playlist()?.id ? 'Change the playlist' : 'New playlist'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(30rem, calc(100vw - 2rem))' }" [visible]="!!playlist()" (visibleChange)="$event || playlist.set(null)">
      @if (playlist()) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="monitoring-playlist-name">Name</label><input pInputText id="monitoring-playlist-name" name="name" autocomplete="off" [ngModel]="own().name" (ngModelChange)="set({ name: $event })" /></div>
          <div class="field"><label for="monitoring-playlist-seconds">Seconds for each</label><p-inputnumber inputId="monitoring-playlist-seconds" name="seconds" fluid [showButtons]="true" [min]="5" [max]="3600" [step]="5" [ngModel]="own().seconds" (ngModelChange)="set({ seconds: $event ?? 30 })" /></div>
          <div class="field">
            <div class="line"><span class="label grow">Dashboards</span><ox-item-picker label="Choose" icon="pi pi-plus" [multiple]="true" [items]="items()" [selected]="own().boards" (selectedChange)="set({ boards: $event })" /></div>
            <ol class="box" cdkDropList [oxReorderList]="own().boards" (onReorder)="move($event)">
              @for (id of own().boards; track id) {
                <li cdkDrag class="line" tabindex="0" [attr.data-reorder-label]="titleOf(id)"><i class="pi pi-bars" cdkDragHandle aria-hidden="true"></i><span class="grow">{{ titleOf(id) }}</span><p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take out ' + titleOf(id)" (onClick)="without(id)" /></li>
              } @empty { <li class="muted small">Choose what to show</li> }
            </ol>
            @if (own().boards.length > 1) { <p class="muted small">Drag them, or press Alt with an arrow key.</p> }
          </div>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="playlist.set(null)" /><p-button label="Save" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    li { gap: 0.75rem; min-height: 2.25rem; padding: 0.25rem 0.5rem 0.25rem 0.75rem; background: var(--p-content-background); color: var(--p-text-color); list-style: none; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -2px; box-shadow: var(--p-focus-ring-shadow); }
    li > .pi { color: var(--p-text-muted-color); cursor: grab; }
    .cdk-drag-preview { border-radius: var(--p-content-border-radius); box-shadow: 0 0 0 1px var(--p-content-border-color), var(--p-overlay-navigation-shadow); }
    .cdk-drag-placeholder { opacity: 0.4; }
  `],
})
export class PlaylistDialog {
  private readonly boards = inject(Boards);
  /** The playlist to change; one without an id is new. */
  readonly playlist = model<Playlist | null>(null);
  protected readonly own = linkedSignal<Playlist>(() => this.playlist() ?? NEW);
  protected readonly items = computed(() => this.boards.all().map(({ id, title, folder }) => ({ id, label: title, detail: this.boards.folder(folder).name })));
  protected readonly ready = computed(() => !!this.own().name.trim() && this.own().boards.length > 0);

  protected titleOf(id: string): string {
    return this.boards.get(id)?.title ?? '';
  }
  protected set(patch: Partial<Playlist>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected without(id: string): void {
    this.set({ boards: this.own().boards.filter((own) => own !== id) });
  }
  protected move(event: ReorderMove): void {
    this.set({ boards: applyReorder(this.own().boards.map((id) => ({ id })), event).map(({ id }) => id) });
  }
  protected save(): void {
    if (!this.ready()) return;
    this.boards.savePlaylist({ ...this.own(), name: this.own().name.trim(), id: this.own().id || newId('playlist') });
    this.playlist.set(null);
  }
}
