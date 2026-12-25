import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, signal, untracked } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Arrange } from './arrange';
import { Boards } from './boards';
import { Clock } from './clock';
import { Current } from './current';
import { Desk } from './desk';
import type { Place } from './model';
import { RowGrid } from './row-grid';
import { count, exactClock } from './words';

/**
 * Dashboards on the whole screen, for a wall: one, or a playlist that goes on by itself. Escape goes back, space
 * stands still, the arrows go to the next and the one before.
 */
@Component({
  selector: 'ox-monitoring-wall',
  imports: [Button, RowGrid],
  providers: [Arrange],
  template: `
    <header>
      <h1>{{ current.board()?.title }}</h1>
      @if (many() > 1) {
        <span class="steps" [attr.aria-label]="at() + 1 + ' of ' + many()">@for (id of boards(); track $index) { <i [class.done]="$index < at()"><b [style.width.%]="$index === at() ? part() * 100 : 0"></b></i> }</span>
      }
      <span class="grow"></span>
      @for (own of picked(); track own.label) { <span class="muted">{{ own.label }} <strong>{{ own.value }}</strong></span> }
      <time>{{ time() }}</time>
      <div class="buttons">
        @if (many() > 1) {
          <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-step-backward" ariaLabel="The one before" (onClick)="step(-1)" />
          <p-button severity="secondary" [text]="true" [rounded]="true" [icon]="paused() ? 'pi pi-play' : 'pi pi-pause'" [ariaLabel]="paused() ? 'Go on' : 'Stand still'" (onClick)="pause()" />
          <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-step-forward" ariaLabel="Next one" (onClick)="step(1)" />
        }
        <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Leave the wall" title="Leave (Escape)" (onClick)="leave()" />
      </div>
    </header>
    <div class="board">
      @for (section of current.board()?.sections ?? []; track section.id) {
        @if (section.title) { <h2>{{ section.title }}@if (current.isFolded(section)) { <small>{{ count(section.panels.length, 'panel') }}</small> }</h2> }
        @if (!current.isFolded(section)) { <ox-monitoring-grid [section]="section" /> }
      }
    </div>
  `,
  styles: `
    :host { position: absolute; inset: 0; z-index: 900; display: flex; flex-direction: column; background: var(--p-content-background); color: var(--p-text-color); outline: none; }
    header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; padding: 0.75rem 1.25rem; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; }
    h2 { margin: 0.5rem 0 0; font-size: 1rem; font-weight: 600; }
    small { margin-inline-start: 0.5rem; color: var(--p-text-muted-color); font-weight: 400; }
    .grow { flex: 1; }
    .muted { color: var(--p-text-muted-color); }
    .muted strong { color: var(--p-text-color); font-weight: 500; }
    time { font-size: 1.125rem; font-variant-numeric: tabular-nums; }
    .buttons { display: flex; opacity: 0.55; transition: opacity 0.2s; }
    .buttons:is(:hover, :focus-within) { opacity: 1; }
    .steps { display: inline-flex; gap: 0.25rem; }
    .steps i { width: 2rem; height: 0.25rem; border-radius: 1rem; background: var(--p-content-border-color); overflow: hidden; }
    .steps b { display: block; height: 100%; background: var(--p-primary-color); }
    .steps .done { background: var(--p-primary-color); }
    .board { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.5rem; min-height: 0; padding: 0 1.25rem 1.25rem; overflow: auto; }
    @media (max-width: 40rem) { header { padding-inline: 1rem; } .board { padding-inline: 1rem; } }
  `,
  host: { tabindex: '-1', role: 'region', 'aria-label': 'On the wall', '(document:keydown)': 'keys($event)' },
})
export class Wall {
  protected readonly current = inject(Current);
  protected readonly count = count;
  private readonly all = inject(Boards);
  private readonly clock = inject(Clock);
  private readonly desk = inject(Desk);
  private readonly from: Place = untracked(this.desk.place);
  private readonly playlist = computed(() => this.all.playlists().find(({ id }) => id === this.desk.playing()?.playlist));
  protected readonly boards = computed(() => (this.playlist()?.boards ?? []).filter((id) => this.all.get(id)));
  protected readonly many = computed(() => this.boards().length);
  protected readonly at = computed(() => this.desk.playing()?.at ?? 0);
  protected readonly paused = computed(() => this.desk.playing()?.paused ?? false);
  private readonly second = signal(Date.now());
  /** How much of its time a dashboard has had, 0 to 1. */
  protected readonly part = signal(0);
  protected readonly time = computed(() => exactClock(this.second(), this.clock.zone()));
  protected readonly picked = computed(() => (this.current.board()?.variables ?? []).filter((own) => !this.current.isAll(own)).map(({ name, label }) => ({ label, value: this.current.values()[name].slice(0, 4).join(', ') })));

  constructor() {
    effect(() => {
      const id = this.boards()[this.at()];
      this.part.set(0);
      if (id) this.desk.place.set({ page: 'boards', board: id });
    });
    const timer = setInterval(() => {
      this.second.set(Date.now());
      if (this.many() < 2 || this.paused()) return;
      this.part.update((own) => own + 1 / this.playlist()!.seconds);
      if (this.part() >= 1) this.step(1);
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => host.focus({ preventScroll: true }));
  }

  protected step(by: number): void {
    this.part.set(0);
    this.desk.playing.update((own) => own && { ...own, at: (own.at + by + this.many()) % this.many() });
  }
  protected pause(): void {
    this.desk.playing.update((own) => own && { ...own, paused: !own.paused });
  }
  protected leave(): void {
    this.desk.playing.set(null);
    // Back to where it was started: the list, or the dashboard itself.
    this.desk.place.set(this.from);
  }
  protected keys(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.leave();
    else if (event.key === ' ' && !(event.target as Element).closest?.('button') && this.many() > 1) this.pause();
    else if (event.key === 'ArrowRight' && this.many() > 1) this.step(1);
    else if (event.key === 'ArrowLeft' && this.many() > 1) this.step(-1);
    else return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}
