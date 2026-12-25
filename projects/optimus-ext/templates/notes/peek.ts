import { Component, computed, inject, input } from '@angular/core';
import { Links } from './links';
import { iconOf, titleOf } from './paths';
import { NoteText } from './text';
import { Vault } from './vault';
import { count, since } from './words';

/** What is behind a link, in the card that opens over it. */
@Component({
  selector: 'ox-notes-peek',
  imports: [NoteText],
  template: `
    @if (file(); as file) {
      <header><i [class]="icon()" aria-hidden="true"></i><strong>{{ title() }}</strong><span>{{ about() }}</span></header>
      @if (file.kind === 'picture') { <img [src]="file.text" [alt]="file.name" /> }
      @else if (file.kind === 'canvas') { <p>A canvas. Press the link to open it.</p> }
      @else if (file.text.trim()) { <div class="inside"><ox-notes-text [file]="file" [heading]="heading()" [depth]="2" /></div> }
      @else { <p>Nothing is written here yet.</p> }
    } @else {
      <header><i class="pi pi-file-plus" aria-hidden="true"></i><strong>{{ target() }}</strong></header>
      <p>There is no such note yet. Press the link to make it.</p>
    }
  `,
  styles: `
    :host { --note-size: 0.875rem; display: flex; flex-direction: column; gap: 0.5rem; width: min(26rem, calc(100vw - 3rem)); max-height: 22rem; }
    header { display: flex; align-items: center; gap: 0.5rem; }
    header .pi, header span, p { color: var(--p-text-muted-color); }
    header strong { overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    header span { flex: none; margin-inline-start: auto; font-size: 0.8125rem; }
    p { margin: 0; font-size: 0.875rem; }
    img { display: block; max-width: 100%; border-radius: var(--p-content-border-radius); }
    .inside { min-height: 0; overflow: auto; }
  `,
})
export class Peek {
  private readonly links = inject(Links);
  private readonly vault = inject(Vault);
  readonly target = input.required<string>();
  readonly heading = input('');
  readonly from = input('');
  protected readonly file = computed(() => this.vault.file(this.target() ? this.links.find(this.target()) : this.from()));
  protected readonly icon = computed(() => iconOf(this.file()!));
  protected readonly title = computed(() => [titleOf(this.file()!), this.heading()].filter(Boolean).join(' › '));
  protected readonly about = computed(() => (this.file()!.kind === 'note' ? `${count(this.links.to(this.file()!.id).length, 'link')} here, ${since(this.file()!.changed)}` : ''));
}
