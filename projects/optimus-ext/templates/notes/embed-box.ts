import { Component, computed, forwardRef, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Desk } from './desk';
import type { LinkParts } from './link-text';
import { Links } from './links';
import { iconOf, titleOf } from './paths';
import { NoteText } from './text';
import { Vault } from './vault';
import { Walk } from './walk';

/** What a note shows of something else: a picture, another note, a part of one, or a canvas to open. */
@Component({
  selector: 'ox-notes-embed',
  imports: [Button, forwardRef(() => NoteText)],
  template: `
    @if (file(); as file) {
      @if (file.kind === 'picture') {
        <button type="button" class="plain focus picture" [attr.aria-label]="'Open ' + file.name" (click)="open($event)"><img [src]="file.text" [alt]="title()" [style.width.px]="width()" /></button>
      } @else {
        <section class="box" [attr.aria-label]="title()">
          <header>
            <i [class]="icon()" aria-hidden="true"></i>
            <button type="button" class="plain focus name" (click)="open($event)">{{ title() }}</button>
          </header>
          @if (file.kind === 'note' && depth() < 3) { <div class="inside"><ox-notes-text [file]="file" [heading]="link().heading" [depth]="depth() + 1" /></div> }
        </section>
      }
    } @else {
      <div class="box none"><i class="pi pi-link" aria-hidden="true"></i><span>{{ link().target }} is not there yet</span>@if (note()) { <p-button size="small" [text]="true" label="Make it" (onClick)="open()" /> }</div>
    }
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .plain { margin: 0; padding: 0; border: 0 none; background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .focus:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 2px; box-shadow: var(--p-focus-ring-shadow); }
    .picture { display: block; max-width: 100%; border-radius: var(--p-content-border-radius); cursor: zoom-in; }
    img { display: block; max-width: 100%; height: auto; border-radius: var(--p-content-border-radius); }
    .box { border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; }
    header { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; border-bottom: 1px solid var(--p-content-border-color); color: var(--p-text-muted-color); font-size: 0.875em; }
    header:last-child { border-bottom: 0 none; }
    .name { font-weight: 600; }
    .name:hover { color: var(--p-primary-color); }
    .inside { max-height: 28rem; padding: 0.875rem 1rem; overflow: auto; }
    .none { display: flex; align-items: center; gap: 0.5rem; padding: 0.375rem 0.75rem; color: var(--p-text-muted-color); font-size: 0.9375em; min-height: 2.5rem; }
  `,
})
export class EmbedBox {
  private readonly links = inject(Links);
  private readonly vault = inject(Vault);
  private readonly walk = inject(Walk);
  private readonly desk = inject(Desk);
  readonly link = input.required<LinkParts>();
  /** The note it stands in: `![[#Costs]]` is a part of that one. */
  readonly from = input('');
  readonly depth = input(0);
  protected readonly file = computed(() => this.vault.file(this.link().target ? this.links.find(this.link().target) : this.from()));
  protected readonly title = computed(() => {
    const file = this.file();
    return file ? [titleOf(file), this.link().heading].filter(Boolean).join(' › ') : '';
  });
  protected readonly icon = computed(() => iconOf(this.file()!));
  /** `![[Rivet.svg|300]]` is 300 pixels wide. */
  protected readonly width = computed(() => Number.parseInt(this.link().alias, 10) || null);
  protected readonly note = computed(() => !/\.\w{2,5}$/.test(this.link().target));

  protected open(event?: MouseEvent): void {
    event?.stopPropagation();
    if (this.file()?.kind === 'picture') this.desk.picture.set(this.file()!.id);
    else this.walk.to({ target: this.link().target, heading: this.link().heading }, event, this.from());
  }
}
