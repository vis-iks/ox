import { Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { Desk } from './desk';
import type { Rested } from './follow';
import { Links } from './links';
import type { Mode, Tab, VaultFile } from './model';
import { NoteTitle } from './note-title';
import { Options } from './options';
import { Peek } from './peek';
import { PropertiesBox } from './properties-box';
import { splitNote } from './properties';
import { NoteSource } from './source';
import { NoteText } from './text';
import { NoteWrite } from './write';

/** One note: its name, its properties and its text, to write in, to read, or as Markdown. */
@Component({
  selector: 'ox-notes-note',
  imports: [NoteSource, NoteText, NoteTitle, NoteWrite, OxHoverCard, Peek, PropertiesBox],
  template: `
    <div class="scroll" #scroll [oxHoverCard]="rested() ? card : null" [oxHoverCardDelay]="100000" #hover="oxHoverCard" (onHide)="rested.set(null)" (scroll)="hover.hide()">
      <article [class.readable]="options.readable()" [style.--note-size.px]="options.size()" (mousedown)="below($event)">
        @if (options.title()) { <ox-notes-title [file]="file()" [active]="active()" (onDown)="writer()?.focus()" /> }
        @if (options.properties() && tab().mode !== 'source' && facts().properties.length) { <ox-notes-properties [file]="file()" /> }
        @switch (tab().mode) {
          @case ('write') { <ox-notes-write [file]="file()" (onRest)="rest($event)" (onDrawn)="drawn.set(drawn() + 1)" /> }
          @case ('source') { <ox-notes-source [file]="file()" (onDrawn)="drawn.set(drawn() + 1)" /> }
          @default {
            @if (empty()) { <p class="empty">Nothing is written here yet.</p> }
            <ox-notes-text [file]="file()" (onRest)="rest($event)" />
          }
        }
      </article>
    </div>
    <ng-template #card>@if (rested(); as link) { <ox-notes-peek [target]="link.target" [heading]="link.heading" [from]="file().id" /> }</ng-template>
  `,
  styles: `
    :host { display: block; height: 100%; min-height: 0; }
    .scroll { height: 100%; overflow: auto; scrollbar-gutter: stable; }
    article { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; box-sizing: border-box; min-height: 100%; padding: 1.25rem 2rem 40vh; }
    article.readable { max-width: 48rem; margin-inline: auto; }
    .empty { margin: 0; color: var(--p-text-muted-color); }
    @container pane (max-width: 34rem) { article { padding-inline: 1.125rem; } }
  `,
})
export class NotePage {
  private readonly desk = inject(Desk);
  private readonly links = inject(Links);
  protected readonly options = inject(Options);
  readonly file = input.required<VaultFile>();
  readonly tab = input.required<Tab>();
  /** It shows, and in the pane where somebody works. */
  readonly active = input(true);
  protected readonly facts = computed(() => this.links.facts(this.file()));
  protected readonly empty = computed(() => !splitNote(this.file().text).body.trim());
  protected readonly rested = signal<Rested | null>(null);
  /** Goes up when a text is on the page, so a jump to a heading can wait for it. */
  protected readonly drawn = signal(0);
  private readonly scroll = viewChild.required<ElementRef<HTMLElement>>('scroll');
  private readonly write = viewChild(NoteWrite);
  private readonly source = viewChild(NoteSource);
  protected readonly writer = computed(() => this.write()?.writer ?? this.source()?.writer ?? null);
  private readonly hover = viewChild.required(OxHoverCard);
  /** How the note was shown last. */
  private readonly shown = signal<Mode | undefined>(undefined);
  private readonly waiting = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    // Commands put things in the text of the note that shows, also before the caret was ever in it.
    effect((onCleanup) => {
      const own = this.active() ? this.writer() : null;
      if (!own) return;
      this.desk.writer.set(own);
      onCleanup(() => untracked(this.desk.writer) === own && this.desk.writer.set(null));
    });
    // Another way to show the note keeps the hands on the keys: the new field takes the caret.
    effect(() => {
      this.drawn();
      const { mode } = untracked(this.tab);
      const before = untracked(this.shown);
      const changed = before && before !== mode;
      this.shown.set(mode);
      if (changed && untracked(this.active) && !untracked(this.desk.phone)) untracked(this.writer)?.focus();
    });
    effect(() => {
      if (this.tab().mode === 'read') this.shown.set('read');
    });
    effect(() => {
      const spot = this.desk.spot();
      const { mode, id } = this.tab();
      if (!spot || spot.tab !== id || spot.file !== this.file().id || (mode !== 'read' && !this.drawn())) return;
      untracked(() => {
        this.desk.spot.set(null);
        setTimeout(() => this.go(spot.heading, spot.line));
      });
    });
  }

  /** A card with the note behind a link, when the pointer rests on it. */
  protected rest(link: Rested): void {
    clearTimeout(this.waiting());
    const stop = () => clearTimeout(this.waiting());
    link.element.addEventListener('pointerleave', stop, { once: true });
    this.waiting.set(setTimeout(() => {
      const hover = this.hover();
      hover.hide();
      this.rested.set(link);
      setTimeout(() => {
        if (!link.element.isConnected || !link.element.matches(':hover, :focus-visible')) return this.rested.set(null);
        hover.show(link.element);
        // The pointer may cross to the card, which closes itself when it is left.
        link.element.addEventListener('pointerleave', () => setTimeout(() => document.querySelector('.ox-hover-card:hover') || hover.hide(), 250), { once: true });
      });
    }, 450));
  }
  /** A press under the text goes on writing at its end. */
  protected below(event: MouseEvent): void {
    if (event.target !== event.currentTarget || this.tab().mode !== 'write' || event.button) return;
    const last = this.write()?.blockElements().at(-1);
    if (!last || event.clientY < last.getBoundingClientRect().bottom) return;
    event.preventDefault();
    this.write()?.toEnd();
  }

  /** Scrolls to a heading, or to the block that a line is in, and lights it up for a moment. */
  private go(heading?: string, line?: number): void {
    const host = this.scroll().nativeElement;
    const facts = this.facts();
    let goal: Element | undefined;
    if (this.tab().mode === 'source') {
      const field = host.querySelector('textarea[spellcheck]:not([rows])') as HTMLTextAreaElement | null;
      const at = line ?? facts.headings.find(({ text }) => text.toLowerCase() === heading?.toLowerCase())?.line ?? 0;
      const from = facts.lines.slice(0, at).join('\n').length + (at ? 1 : 0);
      field?.focus({ preventScroll: true });
      field?.setSelectionRange(from, from + (facts.lines[at]?.length ?? 0));
      host.scrollTop = Math.max(0, (field?.offsetTop ?? 0) + (at / Math.max(1, facts.lines.length)) * (field?.offsetHeight ?? 0) - host.clientHeight / 3);
      return;
    }
    if (heading) {
      const at = facts.headings.findIndex(({ text }) => text.toLowerCase() === heading.toLowerCase());
      goal = [...host.querySelectorAll('.note-text :is(h1, h2, h3, h4, h5, h6)')].filter((own) => !own.closest('ox-notes-embed'))[at];
    } else if (line !== undefined) goal = this.blocks()[this.links.blockAt(this.file(), line)];
    if (!goal) return void (host.scrollTop = 0);
    // Only this box may scroll: `scrollIntoView` moves the panes around it too.
    const [box, own] = [host.getBoundingClientRect(), goal.getBoundingClientRect()];
    host.scrollTop += own.top - box.top - (heading ? 16 : Math.max(16, (box.height - own.height) / 2));
    // Not with a class: the editor would take that away at once.
    const light = 'color-mix(in srgb, var(--p-yellow-400), transparent 65%)';
    const lit = { backgroundColor: light, boxShadow: `0 0 0 0.375rem ${light}` };
    goal.animate?.([lit, { ...lit, offset: 0.45 }, {}], { duration: 2200, easing: 'ease-out' });
  }
  private blocks(): readonly Element[] {
    if (this.write()) return this.write()!.blockElements();
    const parts = this.scroll().nativeElement.querySelectorAll('article > ox-notes-text > .note-text > *');
    return [...parts].flatMap((part) => (part.matches('ox-rich-text-view') ? [...part.children] : [part]));
  }
}
