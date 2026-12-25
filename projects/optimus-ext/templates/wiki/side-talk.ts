import { Component, ElementRef, afterRenderEffect, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Desk } from './desk';
import { marksOf } from './html';
import { LOOK } from './look';
import type { Doc, Remark } from './model';
import { RemarkEditor } from './remark-editor';
import { RemarkThread } from './remark-thread';
import { Talk } from './talk';
import { count } from './words';

/** What people said about words on the page, in the order of the text. */
@Component({
  selector: 'ox-wiki-side-talk',
  imports: [Button, RemarkEditor, RemarkThread],
  template: `
    @if (quoting(); as words) {
      <section class="card on">
        <blockquote>{{ words.text }}</blockquote>
        <ox-wiki-remark-editor closable focused label="What about it?" [doc]="doc()" key="quote" (sent)="say($event)" (left)="desk.quoting.set(null)" />
      </section>
    }
    @for (own of shown(); track own.id) {
      <section class="card" [id]="'said-' + own.id" [class.on]="own.id === active()" [attr.aria-label]="'About ' + own.quote">
        <header class="line">
          <button type="button" class="quote grow" [title]="there(own) ? 'Show it in the text' : 'These words are not on the page any more'" [disabled]="!there(own)" (click)="desk.page(doc().id, { remark: own.id })"><span class="cut">{{ own.quote }}</span></button>
          @if (own.solved) { <p-button size="small" severity="secondary" [text]="true" label="Open again" (onClick)="talk.solve(own, false)" /> }
          @else { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-check" ariaLabel="Solved" title="Solved" (onClick)="talk.solve(own)" /> }
        </header>
        <ox-wiki-thread [remark]="own" [doc]="doc()" />
      </section>
    } @empty { @if (!quoting()) { <p class="muted">{{ solved() ? 'Nothing was solved yet.' : 'Nobody said anything about the text. Choose a few words to begin.' }}</p> } }
    @if (many() || solved()) { <p-button size="small" severity="secondary" [text]="true" [label]="solved() ? 'Show what is open' : counted()" (onClick)="solved.set(!solved())" /> }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.75rem; min-width: 0; }
      .card { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.625rem; padding: 0.625rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
      .card.on { border-color: var(--p-amber-400); box-shadow: 0 0 0 1px var(--p-amber-400); }
      header { margin: -0.25rem -0.375rem 0 0; }
      blockquote, .quote { margin: 0; padding: 0 0 0 0.625rem; border: 0; border-inline-start: 3px solid var(--p-amber-400); background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.875rem; text-align: start; }
      blockquote { overflow-wrap: anywhere; }
      .quote { display: flex; cursor: pointer; }
      .quote:hover:enabled { color: var(--p-text-color); }
      .quote:disabled { cursor: default; text-decoration: line-through; }
      .quote:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    `,
  ],
})
export class SideTalk {
  protected readonly desk = inject(Desk);
  protected readonly talk = inject(Talk);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly doc = input.required<Doc>();
  protected readonly solved = signal(false);
  protected readonly shown = computed(() => this.talk.beside(this.doc(), this.solved()));
  protected readonly many = computed(() => this.talk.beside(this.doc(), true).length);
  protected readonly counted = computed(() => `Show ${count(this.many(), 'solved one')}`);
  protected readonly active = computed(() => this.desk.place().remark ?? null);
  protected readonly quoting = computed(() => (this.desk.quoting()?.page === this.doc().id ? this.desk.quoting() : null));
  private readonly marks = computed(() => new Set(marksOf(this.doc().html)));

  constructor() {
    afterRenderEffect(() => {
      const card = this.active() && this.host.querySelector(`#said-${CSS.escape(this.active()!)}`);
      if (card) card.scrollIntoView({ block: 'nearest' });
    });
  }
  protected there({ id }: Remark): boolean {
    return this.marks().has(id);
  }
  protected say(html: string): void {
    const words = this.quoting()!;
    this.desk.quoting.set(null);
    this.desk.page(this.doc().id, { remark: this.talk.say(this.doc(), html, { words }) });
  }
}
