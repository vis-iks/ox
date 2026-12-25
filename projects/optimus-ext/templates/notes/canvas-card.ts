import { Component, ElementRef, computed, effect, inject, input, output, viewChild } from '@angular/core';
import type { Card } from './canvas-file';
import { targetOf } from './canvas-file';
import { Links } from './links';
import { iconOf, titleOf } from './paths';
import { NoteText } from './text';
import { Vault } from './vault';

/** What is on a card: words, a note, a picture, a site, or the name of a group. */
@Component({
  selector: 'ox-notes-card',
  imports: [NoteText],
  template: `
    @let own = card();
    @if (editing()) {
      @if (own.type === 'group') { <input #field class="label" [value]="own.label ?? ''" aria-label="Name of the group" placeholder="Name" (blur)="onText.emit(field.value.trim())" (keydown.enter)="field.blur()" (keydown.escape)="field.blur(); $event.stopPropagation()" (pointerdown)="$event.stopPropagation()" /> }
      @else { <textarea #field [value]="own.type === 'link' ? own.url : own.type === 'text' ? own.text : ''" [attr.aria-label]="own.type === 'link' ? 'Address' : 'Text of the card, as Markdown'" (blur)="onText.emit(field.value.trim())" (keydown.escape)="field.blur(); $event.stopPropagation()" (keydown.control.enter)="field.blur()" (keydown.meta.enter)="field.blur()" (pointerdown)="$event.stopPropagation()" (wheel)="$event.stopPropagation()"></textarea> }
    } @else {
      @switch (own.type) {
        @case ('group') { @if (own.label) { <span class="label">{{ own.label }}</span> } }
        @case ('text') { @if (own.text) { <div class="inside"><ox-notes-text [markdown]="own.text" /></div> } @else { <p class="none">Press twice to write</p> } }
        @case ('link') { <div class="inside"><a [href]="address()" target="_blank" rel="noopener noreferrer">{{ own.url }}</a></div> }
        @case ('file') {
          @if (file(); as file) {
            @if (file.kind === 'picture') { <img [src]="file.text" [alt]="file.name" draggable="false" /> }
            @else {
              <header><i [class]="icon()" aria-hidden="true"></i><span>{{ title() }}</span></header>
              @if (file.kind === 'note') { <div class="inside note" (wheel)="scroll($event)"><ox-notes-text [file]="file" [depth]="2" /></div> } @else { <p class="none">A canvas</p> }
            }
          } @else { <p class="none">{{ own.file }} is gone</p> }
        }
      }
    }
  `,
  styles: `
    :host { --note-size: 0.875rem; display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; }
    header { display: flex; flex: none; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--p-content-border-color); font-size: 0.875rem; font-weight: 600; }
    header .pi { color: var(--p-text-muted-color); }
    header span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .inside { flex: 1; min-height: 0; padding: 0.75rem; overflow: hidden; overflow-wrap: anywhere; }
    .note { overflow: auto; }
    .none { margin: auto; padding: 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    img { width: 100%; height: 100%; object-fit: contain; }
    textarea { flex: 1; box-sizing: border-box; width: 100%; min-height: 0; padding: 0.75rem; border: 0 none; outline: 0 none; background: transparent; color: inherit; font: inherit; font-size: 0.875rem; line-height: 1.6; resize: none; }
    .label { position: absolute; inset-block-end: 100%; inset-inline-start: 0; max-width: 100%; margin-block-end: 0.25rem; padding: 0.125rem 0.5rem; border: 0 none; border-radius: var(--p-content-border-radius); outline: 0 none; background: color-mix(in srgb, var(--hue, var(--p-text-muted-color)), transparent 80%); color: var(--p-text-color); font: inherit; font-size: 0.875rem; font-weight: 600; white-space: nowrap; }
  `,
})
export class CanvasCard {
  private readonly vault = inject(Vault);
  private readonly links = inject(Links);
  readonly card = input.required<Card>();
  readonly editing = input(false);
  /** The new words, when the field is left. */
  readonly onText = output<string>();
  private readonly field = viewChild<ElementRef<HTMLInputElement | HTMLTextAreaElement>>('field');
  protected readonly file = computed(() => {
    const card = this.card();
    return card.type === 'file' ? this.vault.file(this.links.find(targetOf(card.file))) : undefined;
  });
  protected readonly icon = computed(() => iconOf(this.file()!));
  protected readonly title = computed(() => titleOf(this.file()!));
  protected readonly address = computed(() => {
    const card = this.card();
    return card.type === 'link' ? (/^https?:\/\//.test(card.url) ? card.url : `https://${card.url}`) : '';
  });

  constructor() {
    effect(() => {
      const field = this.field()?.nativeElement;
      if (field) setTimeout(() => (field.focus({ preventScroll: true }), field.setSelectionRange(field.value.length, field.value.length)));
    });
  }
  /** The wheel scrolls a long note on its card, and zooms at its ends. */
  protected scroll(event: WheelEvent): void {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget as HTMLElement;
    if (!event.ctrlKey && (event.deltaY > 0 ? scrollTop + clientHeight < scrollHeight - 1 : scrollTop > 0)) event.stopPropagation();
  }
}
