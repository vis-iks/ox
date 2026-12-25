import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Menu } from '@openng/optimus-ui/menu';
import { Desk } from './desk';
import { PhotoGrid } from './grid';
import { GivesBack } from './keyboard';
import { FILLED, LOOK } from './look';
import { Nothing } from './nothing';
import { Face, PlaceLink } from './parts';
import { People } from './people';
import { ageOn, count, isoDay, longDay } from './words';

/** One person: every photo they are in, how old they were, and with whom they are together. */
@Component({
  selector: 'ox-photos-person',
  imports: [Button, DatePicker, Dialog, Face, FormsModule, GivesBack, Menu, Nothing, PhotoGrid, PlaceLink],
  template: `
    @if (person(); as own) {
      <ox-photos-grid where [name]="'Photos of ' + (own.name || 'this person')" groupBy="month" [photos]="photos()">
        <ng-template #head>
          <div class="who">
            <ox-photos-face [person]="own.id" />
            <div class="grow">
              @if (own.name) { <h2>{{ own.name }}</h2> } @else { <p-button icon="pi pi-pencil" label="Add a name" (onClick)="desk.naming.set(own.id)" /> }
              <p class="muted">{{ facts() }}</p>
              @if (withThem().length) { <ul class="with" aria-label="Often together with">@for (other of withThem(); track other.id) { <li><a [oxPlace]="{ page: 'search', words: own.name + ' ' + other.name }" [title]="other.many"><ox-photos-face class="small" [person]="other.id" /><span>{{ other.name.split(' ')[0] }}</span></a></li> }</ul> }
            </div>
            <div class="line">
              @if (photos().length) { <p-button severity="secondary" [outlined]="true" icon="pi pi-play" label="Slideshow" (onClick)="play()" /> }
              <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" [ariaLabel]="'More about ' + (own.name || 'this person')" title="More" (onClick)="more.toggle($event)" />
            </div>
          </div>
        </ng-template>
        <ox-photos-nothing empty icon="pi pi-user" title="No photos of this person" text="They may all be in the bin." />
      </ox-photos-grid>
      <p-menu #more appendTo="body" [popup]="true" [model]="actions()" />
      <p-dialog closeAriaLabel="Close" [header]="'Birthday of ' + (own.name || 'this person')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [(visible)]="asking">
        @if (asking()) { <p-datepicker [defaultDate]="long" inline ariaLabel="Birthday" [maxDate]="today" [firstDayOfWeek]="1" [ngModel]="bornOn()" (ngModelChange)="setBorn($event)" /> }
      </p-dialog>
    }
  `,
  styles: [LOOK, FILLED, `
    .who { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 1.5rem; padding: 1.25rem 0 0.75rem; }
    .who > .grow { flex: 1 1 14rem; }
    .who > ox-photos-face { --size: 7rem; }
    h2 { font-size: 1.5rem; }
    .with { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.625rem; }
    .with a { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0.125rem 0.625rem 0.125rem 0.125rem; border: 1px solid var(--p-content-border-color); border-radius: 1rem; color: inherit; font-size: 0.875rem; text-decoration: none; }
    .with a:hover { background: var(--p-content-hover-background); }
    @media (max-width: 40rem) { .who { padding-inline: 0.5rem; } .who > ox-photos-face { --size: 4.5rem; } }
  `],
})
export class PersonPage {
  protected readonly desk = inject(Desk);
  private readonly people = inject(People);
  protected readonly today = new Date();
  protected readonly asking = signal(false);
  /** Where the calendar opens: closer to most birthdays than this month. */
  protected readonly long = new Date(new Date().getFullYear() - 35, 0, 1);
  protected readonly person = computed(() => this.people.person(this.desk.place().person));
  protected readonly photos = computed(() => (this.person() ? this.people.photosOf(this.person()!.id) : []));
  protected readonly bornOn = computed(() => { const born = this.person()?.born; return born ? new Date(`${born}T12:00:00`) : null; });
  protected readonly facts = computed(() => { const own = this.person()!; return [count(this.photos().length, 'photo'), own.born && `${ageOn(own.born, new Date())}, born on ${longDay(this.bornOn()!)}`].filter(Boolean).join(', '); });
  protected readonly withThem = computed(() => {
    const own = this.person();
    if (!own?.name) return [];
    const all = new Map<string, number>();
    for (const { people } of this.photos()) for (const id of people) if (id !== own.id) all.set(id, (all.get(id) ?? 0) + 1);
    return [...all].sort((a, b) => b[1] - a[1]).flatMap(([id, many]) => { const other = this.people.person(id); return other?.name && !other.hidden ? [{ id, name: other.name, many: `${count(many, 'photo')} together` }] : []; }).slice(0, 5);
  });
  protected readonly actions = computed<MenuItem[]>(() => {
    const own = this.person()!;
    return [
      { label: own.name ? 'Change the name' : 'Add a name', icon: 'pi pi-pencil', command: () => this.desk.naming.set(own.id) },
      { label: own.born ? 'Remove the birthday' : 'Add a birthday', icon: 'pi pi-gift', command: () => (own.born ? this.people.setBorn(own.id, undefined) : this.asking.set(true)) },
      { label: own.favourite ? 'No longer in front' : 'Keep in front', icon: own.favourite ? 'pi pi-star-fill' : 'pi pi-star', command: () => this.people.favourite(own.id, !own.favourite) },
      { separator: true },
      { label: 'Hide this person', icon: 'pi pi-eye-slash', command: () => { this.people.hide([own.id], true); this.desk.back(); } },
    ];
  });

  protected setBorn(day: Date | null): void {
    if (day) this.people.setBorn(this.person()!.id, isoDay(day));
    this.asking.set(false);
  }
  protected play(): void {
    this.desk.playing.set({ id: 'person', title: this.person()!.name || 'Slideshow', about: '', photos: [...this.photos()].reverse().map(({ id }) => id) });
  }
}
