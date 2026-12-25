import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxFileTarget, type RefusedFile } from 'optimus-ext/file-drop';
import { Acts } from './acts';
import { download } from './csv';
import { Frame } from './frame';
import { LOOK } from './look';
import type { Item, KeptFile } from './model';
import { Act } from './parts';
import { Safe } from './safe';
import { Sharing } from './sharing';
import { newId, weight } from './words';

/** The most a file may be: this example keeps it in the page itself. */
const MOST = 5_000_000;
/** Reads a file into the page. */
export const readKept = (file: File): Promise<KeptFile> => new Promise((done, failed) => {
  const reader = new FileReader();
  reader.onload = () => done({ id: newId('file'), name: file.name, size: file.size, data: String(reader.result) });
  reader.onerror = () => failed(reader.error ?? new Error('The file cannot be read'));
  reader.readAsDataURL(file);
});

/** The files that belong to an item: drop one here to keep it. */
@Component({
  selector: 'ox-passwords-files',
  imports: [Act, Button, OxFileTarget],
  template: `
    <section class="box" aria-label="Files" oxFileTarget #drop="oxFileTarget" multiple dropLabel="Drop to keep it with this item" [maxSize]="most" [disabled]="!may()" (onFiles)="add($event)" (onRefused)="refuse($event)">
      <header><h3 class="grow">Files</h3>@if (may()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a file" (onClick)="drop.choose()" /> }</header>
      <ul class="rows">
        @for (file of item().files; track file.id) {
          <li><i class="pi pi-file muted" aria-hidden="true"></i><span class="two-lines"><span class="cut">{{ file.name }}</span><span class="muted small number">{{ size(file.size) }}</span></span>
            <span class="line none"><ox-passwords-act icon="pi pi-download" [label]="'Download ' + file.name" (press)="get(file)" />@if (may()) { <ox-passwords-act icon="pi pi-times" [label]="'Delete ' + file.name" (press)="remove(file)" /> }</span></li>
        } @empty { <li class="muted small">Recovery codes, a scan, a licence: up to 5 MB each.</li> }
      </ul>
    </section>
  `,
  styles: [LOOK, `:host { display: block; } header p-button { margin-inline-end: -0.5rem; } .none { gap: 0; }`],
})
export class ItemFiles {
  private readonly acts = inject(Acts);
  private readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  private readonly sharing = inject(Sharing);
  readonly item = input.required<Item>();
  protected readonly size = weight;
  protected readonly most = MOST;
  protected readonly may = computed(() => !this.item().removed && this.sharing.may(this.item(), 'change'));

  protected get(file: KeptFile): void {
    this.acts.secretly(this.item(), () => download(file.name, file.data));
  }
  protected remove(file: KeptFile): void {
    this.safe.change(this.item().id, { files: this.item().files.filter(({ id }) => id !== file.id) }, () => `${file.name} is deleted`);
  }
  protected async add(files: readonly File[]): Promise<void> {
    const kept = await Promise.all(files.map(readKept));
    this.safe.change(this.item().id, { files: [...this.item().files, ...kept] }, () => (kept.length === 1 ? `${kept[0].name} is added` : `${kept.length} files added`));
  }
  protected refuse([{ file, reason }]: readonly RefusedFile[]): void {
    this.frame.say(reason === 'folder' ? `${file.name} is a folder` : `${file.name} is larger than 5 MB`);
  }
}
