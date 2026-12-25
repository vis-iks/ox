import { Component, computed, inject } from '@angular/core';
import { Hiring } from './hiring';
import { Journal } from './journal';
import { LOOK } from './look';
import type { Place } from './model';
import { Office } from './office';
import { Face, PlaceLink } from './parts';
import { Staff } from './staff';
import { ageOn, count, dayFromNow, dayWord, firstName, today } from './words';

/** Your own talks, and the birthdays, years in the company, first days and holidays of the next weeks. */
@Component({
  selector: 'ox-hrm-coming',
  imports: [Face, PlaceLink],
  template: `
    <header><h2 class="sub">Coming up</h2></header>
    <ul>
      @for (own of all(); track own.id) {
        <li>
          @if (own.person) { <ox-hrm-face [id]="own.person" /> } @else { <span class="mark"><i [class]="own.icon" aria-hidden="true"></i></span> }
          <div class="grow">@if (own.place; as place) { <a class="link" [oxPlace]="place">{{ own.title }}</a> } @else { <span>{{ own.title }}</span> }<p class="muted small">{{ own.text }}</p></div>
          <span class="muted small number">{{ word(own.day) }}</span>
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `
    :host { display: block; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 1rem; }
    .mark { display: grid; flex: none; width: 2rem; height: 2rem; place-items: center; border-radius: 50%; background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    ul { padding-block: 0.5rem; }
  `],
  host: { class: 'box' },
})
export class ComingUp {
  private readonly hiring = inject(Hiring);
  private readonly journal = inject(Journal);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly word = dayWord;
  protected readonly all = computed(() => {
    const [from, to] = [today(), dayFromNow(31)];
    /** This year's day, or next year's when it was already. */
    const next = (day: string): string => { const own = `${from.slice(0, 4)}${day.slice(4)}`; return own >= from ? own : `${Number(from.slice(0, 4)) + 1}${day.slice(4)}`; };
    const icon = 'pi pi-calendar';
    const viewer = this.office.viewer();
    const talks = [
      ...this.journal.talks().filter((own) => !own.held && (own.person === viewer || own.lead === viewer)).map((own) => { const other = own.person === viewer ? own.lead : own.person; return { id: `w-${own.id}`, person: other, icon, title: `1-on-1 with ${firstName(this.staff.person(other).name)}`, text: `At ${own.at.slice(11, 16)}`, day: own.at.slice(0, 10), place: { page: 'people', person: own.person, tab: 'journal' } as Place }; }),
      ...this.hiring.meetings().filter((own) => own.with.includes(viewer)).map((own) => ({ id: `m-${own.id}`, person: null, icon: 'pi pi-user-plus', title: `Talk with ${this.hiring.candidate(own.candidate)?.name}`, text: `At ${own.at.slice(11, 16)}, ${own.where}`, day: own.at.slice(0, 10), place: this.office.access() === 'member' ? null : ({ page: 'hiring', candidate: own.candidate } as Place) })),
    ];
    const people = this.staff.here().flatMap(({ id, name, born, started }) => {
      const [birthday, years] = [born ? next(born) : '', next(started)];
      return [
        ...(birthday ? [{ id: `b-${id}`, person: id, title: name, text: `Turns ${ageOn(born, birthday)}`, day: birthday }] : []),
        ...(started > from ? [{ id: `s-${id}`, person: id, title: name, text: 'First day', day: started }] : ageOn(started, years) ? [{ id: `y-${id}`, person: id, title: name, text: `${count(ageOn(started, years), 'year')} with us`, day: years }] : []),
      ];
    });
    const free = [...this.office.free()].map(([day, name]) => ({ id: `f-${day}`, person: null, title: name, text: 'Nobody has to work', day, icon, place: null }));
    return [...talks, ...people.map((own) => ({ ...own, icon, place: { page: 'people', person: own.person } as Place })), ...free].filter(({ day }) => day >= from && day <= to).sort((a, b) => a.day.localeCompare(b.day)).slice(0, 8);
  });
}
