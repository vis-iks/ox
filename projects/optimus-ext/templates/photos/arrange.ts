import { type CdkDragDrop, CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, ElementRef, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Albums } from './albums';
import { Library, tileOf } from './library';
import { LOOK } from './look';
import type { Album, Photo } from './model';
import { Picture, labelOf } from './parts';

/** Puts an album in order by hand: drag photos and texts, or move them with the arrow keys, and write between them. */
@Component({
  selector: 'ox-photos-arrange',
  imports: [Button, CdkDrag, CdkDragHandle, CdkDropList, FormsModule, Picture, Textarea],
  template: `
    <p class="muted hint" id="photos-arrange">Drag to change the order. With the keyboard, move what has the focus with the arrow keys. Press + to write before a photo.</p>
    <div class="all" role="list" aria-describedby="photos-arrange" cdkDropList cdkDropListOrientation="mixed" (cdkDropListDropped)="drop($event)">
      @for (own of rows(); track own.id; let at = $index) {
        @if (own.photo; as photo) {
          <div class="photo" role="listitem" cdkDrag tabindex="0" [cdkDragData]="own.id" [attr.data-entry]="own.id" [attr.aria-label]="label(photo) + ', ' + (at + 1) + ' of ' + rows().length" [style.--ratio]="ratio(photo)" (keydown)="move($event, at)">
            <ox-photos-picture [photo]="photo" />
            @if (album().cover === photo.id) { <span class="mark">Cover</span> }
            <p-button class="write" size="small" severity="secondary" [raised]="true" [rounded]="true" icon="pi pi-plus" ariaLabel="Write before this photo" title="Write before this photo" (onClick)="write(photo.id)" />
          </div>
        } @else {
          <div class="text" role="listitem" cdkDrag [cdkDragData]="own.id" [attr.data-entry]="own.id"><i class="pi pi-bars" cdkDragHandle tabindex="0" role="button" aria-label="Move this text" (keydown)="move($event, at)"></i><textarea pTextarea class="grow" rows="1" autoResize aria-label="Text" placeholder="What happened here?" [ngModel]="own.text" [ngModelOptions]="{ updateOn: 'blur' }" (ngModelChange)="albums.rewrite(album().id, own.id, $event)" (blur)="tidy(own.id, $event)"></textarea><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Remove this text" title="Remove" (onClick)="albums.removeText(album().id, own.id)" /></div>
        }
      }
    </div>
    <p-button class="last" size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="Write at the end" (onClick)="write(null)" />
  `,
  styles: [LOOK, `
    :host { display: block; }
    .hint { margin-bottom: 1rem; }
    .all { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .photo { position: relative; flex: none; width: calc(8.5rem * var(--ratio)); height: 8.5rem; border-radius: var(--p-border-radius-md); cursor: grab; }
    .photo ox-photos-picture { width: 100%; height: 100%; border-radius: inherit; }
    .photo:focus-visible, .text i:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 2px; }
    .mark { position: absolute; inset: auto auto 0.375rem 0.375rem; padding: 0 0.5rem; border-radius: 1rem; background: rgb(0 0 0 / 0.66); color: #fff; font-size: 0.75rem; line-height: 1.375rem; }
    .write { position: absolute; inset: 0.375rem auto auto 0.375rem; opacity: 0; --p-button-sm-icon-only-width: 1.75rem; }
    .photo:hover .write, .write:focus-within { opacity: 1; }
    .text { display: flex; flex: 1 0 100%; align-items: center; gap: 0.5rem; padding: 0.5rem 0; background: var(--p-content-background); }
    .text i { padding: 0.5rem; color: var(--p-text-muted-color); cursor: grab; border-radius: var(--p-content-border-radius); }
    .last { display: block; margin-top: 1rem; }
    .cdk-drag-placeholder { opacity: 0.3; }
    .cdk-drag-preview { box-shadow: var(--p-overlay-popover-shadow); }
    @media (hover: none) { .write { opacity: 1; } }
  `],
})
export class Arrange {
  protected readonly albums = inject(Albums);
  private readonly library = inject(Library);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly album = input.required<Album>();
  /** A text that was just added stays while it is still empty. */
  private readonly fresh = signal<string | null>(null);
  protected readonly rows = computed(() => this.album().entries.flatMap((own): { id: string; photo?: Photo; text: string }[] => {
    if ('text' in own) return [{ id: own.id, text: own.text }];
    const photo = this.library.photo(own.photo);
    return photo && !photo.binned ? [{ id: own.id, photo, text: '' }] : [];
  }));
  protected readonly label = labelOf;
  protected readonly ratio = (photo: Photo): number => { const { width, height } = tileOf(photo); return Math.min(2.2, Math.max(0.6, width / height)); };

  protected drop({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    this.place(previousIndex, currentIndex);
  }
  private place(from: number, to: number): void {
    const rows = this.rows();
    if (from === to || to < 0 || to >= rows.length) return;
    const rest = rows.filter((_, at) => at !== from);
    this.albums.move(this.album().id, [rows[from].id], rest[to]?.id ?? null);
  }
  protected move(event: KeyboardEvent, at: number): void {
    const to = { ArrowLeft: at - 1, ArrowUp: at - 1, ArrowRight: at + 1, ArrowDown: at + 1, Home: 0, End: this.rows().length - 1 }[event.key];
    if (to === undefined || event.target !== event.currentTarget) return;
    event.preventDefault();
    const id = this.rows()[at].id;
    this.place(at, to);
    this.focus(id, (row) => row.querySelector<HTMLElement>('i[tabindex]') ?? row);
  }
  protected write(before: string | null): void {
    const id = this.albums.write(this.album().id, before);
    this.fresh.set(id);
    this.focus(id, (row) => row.querySelector('textarea'));
  }
  /** A text left empty goes away again. */
  protected tidy(id: string, event: Event): void {
    if (this.fresh() === id && !(event.target as HTMLTextAreaElement).value.trim()) this.albums.rewrite(this.album().id, id, '');
    this.fresh.set(null);
  }
  private focus(id: string, inside: (row: HTMLElement) => HTMLElement | null): void {
    setTimeout(() => { const row = this.host.querySelector<HTMLElement>(`[data-entry="${id}"]`); if (row) inside(row)?.focus(); });
  }
}
