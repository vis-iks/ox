import { Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Desk } from './desk';
import { PhotoGrid } from './grid';
import { isForPage } from './jump';
import { Library } from './library';
import { LOOK } from './look';
import { MemoryRow } from './memory-row';
import { Nothing } from './nothing';
import { Overview } from './overview';
import { Picked } from './picked';
import { Uploads } from './uploads';
import { YearsBar } from './years-bar';
import { dayStart } from './words';

/** From far to close: years, months, and days with ever bigger photos. */
const STEPS = ['years', 'months', 110, 150, 200, 270, 360] as const;
const VIEWS = [{ id: 'years', name: 'Years' }, { id: 'months', name: 'Months' }, { id: 'days', name: 'Days' }] as const;
type View = (typeof VIEWS)[number]['id'];

/** Everything by day, the newest first. Ctrl and the wheel, or + and −, go from single photos to whole years. */
@Component({
  selector: 'ox-photos-timeline',
  imports: [Button, FormsModule, MemoryRow, Nothing, Overview, PhotoGrid, SelectButton, YearsBar],
  template: `
    @if (view() === 'days') {
      <div class="days">
        <ox-photos-grid #photos bare stacks where name="All photos by day" [photos]="library.timeline()" [rowHeight]="height()">
          <ng-template #head><ox-photos-memories /></ng-template>
          <ox-photos-nothing empty icon="pi pi-images" title="No photos yet" text="Drop photos or videos anywhere on this page."><p-button icon="pi pi-upload" label="Upload photos" (onClick)="uploads.open.set(true)" /></ox-photos-nothing>
        </ox-photos-grid>
        @if (library.timeline().length) { <ox-photos-years-bar [grid]="photos.grid()" /> }
      </div>
    } @else { <ox-photos-overview [by]="view() === 'years' ? 'year' : 'month'" (closer)="closer($event)" /> }
    @if (!picked.ids().length) { <div class="zoom" role="group" aria-label="How close">
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-minus" ariaLabel="Further away" title="Further away (−)" [disabled]="step() === 0" (onClick)="zoom(-1)" />
      <p-selectbutton size="small" optionLabel="name" optionValue="id" ariaLabel="Years, months or days" [options]="views" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="to($event)" />
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" ariaLabel="Closer" title="Closer (+)" [disabled]="step() === last" (onClick)="zoom(1)" />
    </div> }
  `,
  styles: [LOOK, `
    :host { position: relative; display: block; height: 100%; min-height: 0; }
    .days { display: flex; height: 100%; }
    ox-photos-grid { flex: 1; }
    .zoom { position: absolute; inset: auto auto 1rem 50%; z-index: 4; translate: -50% 0; display: flex; align-items: center; gap: 0.125rem; padding: 0.25rem; border: 1px solid var(--p-content-border-color); border-radius: 2rem; background: var(--p-content-background); box-shadow: var(--p-overlay-popover-shadow); }
    p-selectbutton { --p-togglebutton-border-radius: 2rem; }
  `],
  host: { '(wheel)': 'wheel($event)', '(document:keydown)': 'key($event)' },
})
export class TimelinePage {
  protected readonly desk = inject(Desk);
  protected readonly library = inject(Library);
  protected readonly uploads = inject(Uploads);
  protected readonly picked = inject(Picked);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly photos = viewChild<PhotoGrid>('photos');
  protected readonly views = [...VIEWS];
  protected readonly last = STEPS.length - 1;
  readonly step = signal(4);
  readonly view = computed<View>(() => (this.step() === 0 ? 'years' : this.step() === 1 ? 'months' : 'days'));
  protected readonly height = computed(() => { const own = STEPS[this.step()]; return typeof own === 'number' ? own : 200; });
  private readonly wheeled = signal(0);

  constructor() {
    // Somebody asked for a day: from the viewer, a memory or an album.
    effect(() => {
      const day = this.desk.going();
      if (!day) return;
      untracked(() => { this.desk.going.set(null); this.closer(day); });
    });
  }

  zoom(way: 1 | -1): void {
    const top = this.photos()?.grid().scrollTop() ?? 0;
    const now = this.day(top);
    this.step.update((step) => Math.min(this.last, Math.max(0, step + way)));
    // The same day stays on screen when the photos get another size.
    if (now && top > 300 && this.view() === 'days') this.closer(now, this.step());
  }
  protected to(view: View): void {
    this.step.set(view === 'years' ? 0 : view === 'months' ? 1 : 4);
  }
  /** Goes to a day, or to the first one before it that has photos. */
  closer(day: Date, step = Math.max(4, this.step())): void {
    this.step.set(step);
    // Twice: the grid has to be there first, and then know how wide it is.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const grid = this.photos()?.grid();
      const until = dayStart(day).getTime() + 86_400_000;
      const header = grid?.layout().headers.find(({ kind, at }) => kind === 'day' && at < until);
      if (header) grid!.scrollTo(header.y + this.above() - 8);
    }));
  }
  /** How high the memories are, which stand above the first day. */
  private above(): number {
    return this.host.querySelector<HTMLElement>('ox-justified-grid > .top')?.offsetHeight ?? 0;
  }
  private day(top: number): Date | null {
    const header = this.photos()?.grid().layout().headers.filter(({ kind, y }) => kind === 'day' && y <= top + 60).at(-1);
    return header ? new Date(header.at) : null;
  }
  protected wheel(event: WheelEvent): void {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    // One turn of the wheel is one step, however finely it turns.
    this.wheeled.update((own) => own + event.deltaY);
    if (Math.abs(this.wheeled()) < 60) return;
    this.zoom(this.wheeled() < 0 ? 1 : -1);
    this.wheeled.set(0);
  }
  protected key(event: KeyboardEvent): void {
    if (this.desk.covered() || event.defaultPrevented || !isForPage(event)) return;
    if (event.key === '+' || event.key === '=') this.zoom(1);
    else if (event.key === '-') this.zoom(-1);
    else return;
    event.preventDefault();
  }
}
