import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Albums } from './albums';
import { Desk } from './desk';
import { Library } from './library';
import { type Memory, memoriesOf } from './memories';
import { Picture } from './parts';
import { People } from './people';

/** What the page brings back today, above the timeline: a row of cards that each play a few photos. */
@Component({
  selector: 'ox-photos-memories',
  imports: [Button, Picture],
  template: `
    <h2 class="hidden">Memories</h2>
    <ul #row tabindex="-1" (scroll)="moved()">
      @for (own of cards(); track own.memory.id) {
        <li><button type="button" (click)="desk.playing.set(own.memory)"><ox-photos-picture [photo]="own.cover" /><span><strong>{{ own.memory.title }}</strong>@if (own.memory.about.length < 34) { <small>{{ own.memory.about }}</small> }</span></button></li>
      }
    </ul>
    @if (more().before) { <p-button class="before" severity="secondary" [raised]="true" [rounded]="true" icon="pi pi-chevron-left" ariaLabel="Memories before these" (onClick)="step(-1)" /> }
    @if (more().after) { <p-button class="after" severity="secondary" [raised]="true" [rounded]="true" icon="pi pi-chevron-right" ariaLabel="More memories" (onClick)="step(1)" /> }
  `,
  styles: `
    :host { position: relative; display: block; margin: 1rem 0 0.25rem; }
    ul { display: flex; gap: 0.75rem; margin: 0; padding: 0; list-style: none; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; outline: none; }
    li { flex: none; scroll-snap-align: start; }
    button { position: relative; display: block; width: 9.5rem; height: 13rem; padding: 0; border: 0; border-radius: var(--p-border-radius-xl); overflow: clip; background: none; color: #fff; font: inherit; text-align: start; cursor: pointer; }
    ox-photos-picture { width: 100%; height: 100%; transition: scale 0.3s; }
    button:hover ox-photos-picture { scale: 1.04; }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -3px; }
    span { position: absolute; inset: auto 0 0; display: grid; gap: 0.125rem; padding: 2.5rem 0.75rem 0.75rem; background: linear-gradient(transparent, rgb(0 0 0 / 0.72)); overflow-wrap: anywhere; }
    strong { font-weight: 600; line-height: 1.3; }
    small { font-size: 0.8125rem; line-height: 1.35; opacity: 0.9; }
    p-button { position: absolute; top: 50%; translate: 0 -50%; }
    .before { inset-inline-start: 0.5rem; }
    .after { inset-inline-end: 0.5rem; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (max-width: 40rem) { button { width: 7.5rem; height: 10.5rem; } p-button { display: none; } }
    @media (prefers-reduced-motion: reduce) { ox-photos-picture { transition: none; } }
  `,
})
export class MemoryRow {
  protected readonly desk = inject(Desk);
  private readonly library = inject(Library);
  private readonly albums = inject(Albums);
  private readonly people = inject(People);
  private readonly row = viewChild.required<ElementRef<HTMLElement>>('row');
  protected readonly more = signal({ before: false, after: true });
  protected readonly cards = computed(() => memoriesOf(this.library.timeline(), this.albums.all(), this.people.named().filter(({ person }) => person.favourite).map(({ person }) => person)).flatMap((memory: Memory) => { const cover = this.library.photo(memory.cover); return cover ? [{ memory, cover }] : []; }));

  protected moved(): void {
    const { scrollLeft, clientWidth, scrollWidth } = this.row().nativeElement;
    this.more.set({ before: scrollLeft > 8, after: scrollLeft + clientWidth < scrollWidth - 8 });
  }
  protected step(way: number): void {
    const row = this.row().nativeElement;
    row.scrollBy({ left: way * row.clientWidth * 0.8, behavior: 'smooth' });
  }
}
