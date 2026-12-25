import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tab, TabList, Tabs } from '@openng/optimus-ui/tabs';
import { injectScreen } from 'optimus-ext/app-shell';
import { Doubles } from './doubles';
import { PhotoGrid } from './grid';
import { Library } from './library';
import { FILLED, LOOK } from './look';
import type { Photo } from './model';
import { Nothing } from './nothing';
import { Picked } from './picked';
import { Storage } from './storage';
import { bigOf, blurredOf, oldScreensOf, twinsOf } from './tidying';
import { count, number, size, sum } from './words';

type Part = 'storage' | 'doubles' | 'big' | 'blurred' | 'screens';

/** Making room: how full it is, the same photo twice, big videos, blurred ones and old screenshots. */
@Component({
  selector: 'ox-photos-tidy',
  imports: [Button, Doubles, Nothing, PhotoGrid, Storage, Tab, TabList, Tabs],
  template: `
    <p-tabs scrollable [value]="part()" (valueChange)="choose($event)"><p-tablist>@for (own of parts(); track own.id) { <p-tab [value]="own.id">{{ own.name }}@if (own.many) { <span class="many">{{ number(own.many) }}</span> }</p-tab> }</p-tablist></p-tabs>
    @switch (part()) {
      @case ('storage') { <div class="page"><ox-photos-storage /></div> }
      @case ('doubles') { <div class="page"><ox-photos-doubles /></div> }
      @default {
        @let own = shown();
        @if (own.photos.length) { <div class="head"><p class="muted grow">{{ own.about }} {{ sum() }}.</p><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-check-square" [label]="all() ? 'Pick none' : 'Pick all'" (onClick)="pickAll()" /></div> }
        <ox-photos-grid groupBy="none" [rowHeight]="phone() ? 290 : 170" [name]="own.name" [photos]="own.photos">
          <ng-template #over let-photo><span class="size">{{ size(photo.bytes) }}</span></ng-template>
          <ox-photos-nothing empty icon="pi pi-check-circle" [title]="own.none" text="Nothing to do here." />
        </ox-photos-grid>
      }
    }
  `,
  styles: [LOOK, FILLED, `
    p-tabs { display: block; padding-inline: 0.5rem; }
    .many { margin-inline-start: 0.5rem; opacity: 0.75; font-size: 0.8125rem; font-weight: 400; font-variant-numeric: tabular-nums; }
    .page { flex: 1; min-height: 0; overflow: auto; padding: 1.5rem 1.5rem 2rem; }
    .size { position: absolute; inset: auto 0.375rem 0.375rem auto; padding: 0 0.5rem; border-radius: 1rem; background: rgb(0 0 0 / 0.66); color: #fff; font-size: 0.75rem; line-height: 1.375rem; white-space: nowrap; }
  `],
})
export class TidyPage {
  private readonly library = inject(Library);
  private readonly picked = inject(Picked);
  protected readonly phone = injectScreen().phone;
  protected readonly number = number;
  protected readonly size = size;
  protected readonly part = signal<Part>('storage');
  private readonly found = computed<Readonly<Record<'big' | 'blurred' | 'screens', readonly Photo[]>>>(() => ({ big: bigOf(this.library.mine()), blurred: blurredOf(this.library.mine()), screens: oldScreensOf(this.library.mine()) }));
  protected readonly parts = computed<readonly { readonly id: Part; readonly name: string; readonly many: number }[]>(() => [
    { id: 'storage', name: 'Storage', many: 0 }, { id: 'doubles', name: 'Doubles', many: twinsOf(this.library.mine()).length }, { id: 'big', name: 'Big files', many: this.found().big.length },
    { id: 'blurred', name: 'Blurred', many: this.found().blurred.length }, { id: 'screens', name: 'Old screenshots', many: this.found().screens.length },
  ]);
  protected readonly shown = computed(() => ({
    big: { name: 'Big files', about: 'The biggest first.', none: 'No big files', photos: this.found().big },
    blurred: { name: 'Blurred', about: 'Look before you delete: some are blurred on purpose.', none: 'Everything is sharp', photos: this.found().blurred },
    screens: { name: 'Old screenshots', about: 'More than a year old, and never opened since.', none: 'No old screenshots', photos: this.found().screens },
  })[this.part() as 'big' | 'blurred' | 'screens']);
  protected readonly sum = computed(() => `${count(this.shown().photos.length, 'file')}, ${size(sum(this.shown().photos.map(({ bytes }) => bytes)))}`);
  protected readonly all = computed(() => this.picked.ids().length === this.shown().photos.length);

  protected choose(part: string | number | undefined): void {
    this.picked.clear();
    this.part.set(part as Part);
  }
  protected pickAll(): void {
    this.picked.ids.set(this.all() ? [] : this.shown().photos.map(({ id }) => id));
  }
}
