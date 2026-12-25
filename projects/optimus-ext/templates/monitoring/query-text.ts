import { Component, DestroyRef, ElementRef, afterRenderEffect, computed, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { FUNCTIONS, GROUPS } from './language';
import { type Token, tokens } from './lexer';
import type { Trouble } from './model';
import { type Suggestion, suggest } from './suggest';

let made = 0;
/** A piece of the text in one colour. */
interface Piece {
  readonly text: string;
  readonly look: string;
  readonly wrong: boolean;
}
const lookOf = ({ kind, text }: Token): string => (kind === 'name' ? (Object.hasOwn(FUNCTIONS, text) || Object.hasOwn(GROUPS, text) || text === 'by' || text === 'without' || text === 'offset' ? 'word' : 'name') : kind);

/**
 * A field for a query: colours its words, shows where a mistake is, and says what can come next. Enter asks at once;
 * without it the question is asked when you stop typing.
 */
@Component({
  selector: 'ox-monitoring-query-text',
  template: `
    <div class="field" [class.invalid]="!!trouble()">
      <pre #shown aria-hidden="true">@for (piece of pieces(); track $index) {<span [class]="piece.look" [class.wrong]="piece.wrong">{{ piece.text }}</span>}{{ '\\n' }}</pre>
      <textarea #area spellcheck="false" autocapitalize="off" autocomplete="off" rows="1" [attr.aria-label]="label()" [attr.aria-invalid]="!!trouble()" aria-autocomplete="list" [attr.aria-controls]="open() ? id : null" [attr.aria-activedescendant]="open() ? id + '-' + active() : null" [attr.aria-describedby]="trouble() ? id + '-trouble' : null" [placeholder]="placeholder()" [value]="draft()" (input)="typed()" (keydown)="keys($event)" (keyup)="follow()" (click)="follow()" (focus)="draft() || offer()" (blur)="left()"></textarea>
    </div>
    <ul #list popover="manual" role="listbox" [id]="id" [attr.aria-label]="'What can come next'" (pointerdown)="$event.preventDefault()">
      @for (own of offered().items; track own.text) { <li role="option" [id]="id + '-' + $index" [attr.aria-selected]="$index === active()" [class.active]="$index === active()" (pointerenter)="active.set($index)" (click)="take(own)"><span class="what">{{ own.text }}</span><span class="detail">{{ own.detail }}</span></li> }
    </ul>
    @if (trouble(); as wrong) { <p class="trouble" role="status" [id]="id + '-trouble'"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i><span>{{ wrong.text }}@if (wrong.hint) { <small> {{ wrong.hint }}</small> }</span></p> }
  `,
  styles: `
    :host { display: grid; gap: 0.375rem; min-width: 0; }
    .field { position: relative; border: 1px solid var(--p-inputtext-border-color); border-radius: var(--p-inputtext-border-radius); background: var(--p-inputtext-background); }
    .field:hover { border-color: var(--p-inputtext-hover-border-color); }
    .field:focus-within { border-color: var(--p-inputtext-focus-border-color); outline: var(--p-inputtext-focus-ring-width) var(--p-inputtext-focus-ring-style) var(--p-inputtext-focus-ring-color); box-shadow: var(--p-inputtext-focus-ring-shadow); }
    .field.invalid { border-color: var(--p-inputtext-invalid-border-color); }
    pre, textarea { box-sizing: border-box; margin: 0; padding: 0.5rem 0.75rem; border: 0; font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; font-size: 0.875rem; font-weight: 400; line-height: 1.5rem; letter-spacing: 0; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 2; }
    pre { min-height: 2.5rem; color: var(--p-text-color); }
    textarea { position: absolute; inset: 0; width: 100%; height: 100%; background: none; color: transparent; caret-color: var(--p-text-color); outline: none; resize: none; overflow: hidden; }
    textarea::placeholder { color: var(--p-inputtext-placeholder-color); }
    textarea::selection { background: color-mix(in srgb, var(--p-primary-color) 28%, transparent); }
    .word { color: light-dark(var(--p-violet-700), var(--p-violet-300)); }
    .string { color: light-dark(var(--p-green-700), var(--p-green-300)); }
    :is(.number, .length) { color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    .variable { color: light-dark(var(--p-sky-700), var(--p-sky-300)); font-weight: 600; }
    .mark { color: var(--p-text-muted-color); }
    .wrong { text-decoration: underline wavy light-dark(var(--p-red-500), var(--p-red-400)); text-decoration-skip-ink: none; }
    ul { position: fixed; inset: auto; margin: 0; padding: var(--p-list-padding); width: min(30rem, 90vw); max-height: 17rem; overflow: auto; border: 1px solid var(--p-overlay-select-border-color); border-radius: var(--p-overlay-select-border-radius); background: var(--p-overlay-select-background); color: var(--p-overlay-select-color); box-shadow: var(--p-overlay-select-shadow); list-style: none; font-size: 0.875rem; }
    li { display: flex; align-items: baseline; gap: 1rem; padding: 0.25rem 0.75rem; border-radius: var(--p-list-option-border-radius); cursor: pointer; }
    li.active { background: var(--p-list-option-focus-background); color: var(--p-list-option-focus-color); }
    .what { flex: none; max-width: 65%; font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; font-size: 0.8125rem; overflow-wrap: anywhere; }
    .detail { flex: 1; min-width: 0; color: var(--p-text-muted-color); font-size: 0.8125rem; text-align: end; text-overflow: ellipsis; white-space: nowrap; overflow: hidden; }
    .trouble { display: flex; align-items: baseline; gap: 0.5rem; margin: 0; color: light-dark(var(--p-red-600), var(--p-red-400)); font-size: 0.875rem; }
    .trouble i { font-size: 0.8125rem; }
    .trouble small { color: var(--p-text-muted-color); font-size: inherit; }
  `,
})
export class QueryText {
  readonly text = input.required<string>();
  readonly kind = input<'metrics' | 'logs'>('metrics');
  readonly label = input('Query');
  readonly placeholder = input('');
  /** The names of the variables that can be used. */
  readonly variables = input<readonly string[]>([]);
  readonly trouble = input<Trouble | null>(null);
  readonly textChange = output<string>();
  protected readonly id = `ox-monitoring-query-${++made}`;
  protected readonly draft = linkedSignal(() => this.text());
  protected readonly open = signal(false);
  protected readonly active = signal(0);
  private readonly cursor = signal(0);
  protected readonly offered = computed(() => suggest(this.draft(), this.cursor(), this.kind(), this.variables()));
  /** The text cut into its words, with the spaces between them. */
  protected readonly pieces = computed<readonly Piece[]>(() => {
    const [text, wrong] = [this.draft(), this.draft() === this.text() ? this.trouble() : null];
    const all: Piece[] = [];
    let at = 0;
    const add = (to: number, look: string): void => {
      if (to > at) all.push({ text: text.slice(at, to), look, wrong: !!wrong && at < wrong.to && to > wrong.from });
      at = Math.max(at, to);
    };
    for (const own of tokens(text, true)) {
      add(own.from, '');
      add(own.to, lookOf(own));
    }
    return all;
  });
  private readonly area = viewChild.required<ElementRef<HTMLTextAreaElement>>('area');
  private readonly shown = viewChild.required<ElementRef<HTMLElement>>('shown');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly waiting = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.waiting()));
    afterRenderEffect(() => {
      const list = this.list().nativeElement;
      const open = this.open() && this.offered().items.length > 0;
      if (open !== list.matches(':popover-open')) list.togglePopover(open);
      if (!open) return;
      const spot = this.spotOf(this.offered().from);
      const below = spot.bottom + 4 + list.offsetHeight < innerHeight;
      list.style.left = `${Math.max(8, Math.min(spot.left, innerWidth - list.offsetWidth - 8))}px`;
      list.style.top = `${below ? spot.bottom + 4 : spot.top - 4 - list.offsetHeight}px`;
      list.children[this.active()]?.scrollIntoView({ block: 'nearest' });
    });
  }
  /** Where a character stands on the screen: read from the coloured text under the field. */
  private spotOf(at: number): DOMRect {
    const pre = this.shown().nativeElement;
    const range = document.createRange();
    let left = at;
    for (const node of [...pre.querySelectorAll('span')].map((own) => own.firstChild as Text)) {
      if (left <= node.length) {
        range.setStart(node, left);
        range.setEnd(node, left);
        const [box] = range.getClientRects();
        if (box) return box;
      }
      left -= node.length;
    }
    const box = pre.getBoundingClientRect();
    return new DOMRect(box.left + 12, box.bottom - 32, 0, 24);
  }

  protected offer(): void {
    this.follow();
    this.active.set(0);
    this.open.set(true);
  }
  protected follow(): void {
    this.cursor.set(this.area().nativeElement.selectionStart);
  }
  protected typed(): void {
    this.draft.set(this.area().nativeElement.value);
    this.offer();
    clearTimeout(this.waiting());
    // While there are words to choose from, the query is not finished.
    this.waiting.set(setTimeout(() => (this.open() && this.offered().items.length) || this.ask(), 450));
  }
  protected left(): void {
    this.open.set(false);
    this.ask();
  }
  private ask(): void {
    clearTimeout(this.waiting());
    if (this.draft() !== this.text()) this.textChange.emit(this.draft());
  }
  protected take({ put, back }: Suggestion): void {
    const { from, to } = this.offered();
    const area = this.area().nativeElement;
    const text = this.draft().slice(0, from) + put + this.draft().slice(to);
    this.draft.set(text);
    area.value = text;
    area.setSelectionRange(from + put.length - back, from + put.length - back);
    // Between the braces of a label there is more to choose.
    if (back) this.offer();
    else this.open.set(false);
    this.follow();
    clearTimeout(this.waiting());
    this.waiting.set(setTimeout(() => this.ask(), 450));
  }
  protected keys(event: KeyboardEvent): void {
    const { items } = this.offered();
    const open = this.open() && items.length > 0;
    if (event.key === ' ' && event.ctrlKey) this.offer();
    else if (open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) this.active.update((at) => (at + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
    else if (open && (event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) this.take(items[this.active()]);
    else if (open && event.key === 'Escape') { this.open.set(false); this.ask(); }
    else if (event.key === 'Enter' && !event.shiftKey) this.ask();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
}
