import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Tab as PTab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import { Tag } from '@openng/optimus-ui/tag';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { HistoryList } from './history-list';
import { Journal } from './journal';
import { LOOK } from './look';
import type { Tab } from './model';
import { Office } from './office';
import { PapersTab } from './papers-tab';
import { Face, PersonLink, Today, hrefOf } from './parts';
import { PayTab } from './pay-tab';
import { PersonAbout } from './person-about';
import { PersonCareer } from './person-career';
import { PersonJournal } from './person-journal';
import { PersonLeave } from './person-leave';
import { PersonReviews } from './person-reviews';
import { PersonTasks } from './person-tasks';
import { PictureDialog } from './picture-dialog';
import { type Right, Staff } from './staff';
import { Tasks } from './tasks';
import { firstName, shortDay, stay, today } from './words';

const TABS: readonly { readonly id: Tab; readonly name: string; readonly right?: Right }[] = [
  { id: 'about', name: 'Overview' },
  { id: 'career', name: 'Career' },
  { id: 'journal', name: '1-on-1s', right: 'work' },
  { id: 'reviews', name: 'Reviews', right: 'work' },
  { id: 'leave', name: 'Time off', right: 'work' },
  { id: 'pay', name: 'Pay', right: 'home' },
  { id: 'papers', name: 'Papers', right: 'work' },
  { id: 'tasks', name: 'To do', right: 'work' },
  { id: 'history', name: 'History', right: 'work' },
];

/** Everything about one person. What you see of it depends on who you are; `Staff.may` decides. */
@Component({
  selector: 'ox-hrm-person-view',
  imports: [Button, Face, FormsModule, HistoryList, Menu, OxInlineEdit, PTab, PapersTab, PayTab, PersonAbout, PersonCareer, PersonJournal, PersonLeave, PersonLink, PersonReviews, PersonTasks, PictureDialog, TabList, TabPanel, TabPanels, Tabs, Tag, Today],
  template: `
    @let own = person();
    <header>
      <div class="picture"><ox-hrm-face size="6rem" [id]="own.id" />@if (self() || hr()) { <button type="button" [attr.aria-label]="'Change the picture of ' + own.name" title="Change the picture" (click)="picturing.set(own.id)"><i class="pi pi-camera" aria-hidden="true"></i></button> }</div>
      <div class="grow">
        <div class="line wrap"><h2>{{ own.name }}</h2>@for (tag of tags(); track tag.text) { <p-tag [severity]="$any(tag.severity)" [value]="tag.text" /> }</div>
        <p class="muted">{{ own.role }}, {{ office.team(own.team).name }}</p>
        <p class="line wrap facts small"><ox-hrm-today [id]="own.id" />@if (own.lead) { <span class="line lead"><span class="muted">Lead:</span><ox-hrm-person small [id]="own.lead" /></span> }<span class="muted">{{ gone() ? 'Was here for ' + length() : own.started > now ? 'Begins ' + short(own.started) : 'Here for ' + length() }}</span></p>
        @if (self()) { <ox-inline-edit class="about" ariaLabel="About you" [value]="own.about" [display]="own.about || 'Write something about yourself'" (onCommit)="staff.own(own.id, { about: '' + $event })" /> }
        @else if (own.about) { <p class="about">{{ own.about }}</p> }
      </div>
      <div class="line acts">
        <a class="p-button p-component p-button-outlined p-button-secondary p-button-sm" [href]="'mailto:' + own.email"><i class="pi pi-envelope p-button-icon" aria-hidden="true"></i><span class="p-button-label">Mail</span></a>
        @if (own.phone) { <a class="p-button p-component p-button-outlined p-button-secondary p-button-sm p-button-icon-only" [href]="'tel:' + own.phone.split(' ').join('')" [attr.aria-label]="'Call ' + own.phone" [title]="own.phone"><i class="pi pi-phone p-button-icon" aria-hidden="true"></i></a> }
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-ellipsis-h" ariaLabel="More" title="More" (onClick)="more.toggle($event)" />
        <p-menu #more appendTo="body" [popup]="true" [model]="$any(items())" />
      </div>
    </header>
    <p-tabs scrollable [value]="tab()" (valueChange)="go($any($event))">
      <p-tablist>@for (page of tabs(); track page.id) { <p-tab [value]="page.id">{{ page.name }}@if (page.id === 'tasks' && left()) { <span class="many number">{{ left() }}</span> }</p-tab> }</p-tablist>
      <p-tabpanels>
        @for (page of tabs(); track page.id) {
          <p-tabpanel [value]="page.id">
            @if (page.id === tab()) {
              @switch (page.id) {
                @case ('about') { <ox-hrm-about [person]="own" /> }
                @case ('career') { <ox-hrm-career [person]="own" /> }
                @case ('journal') { <ox-hrm-journal [person]="own" /> }
                @case ('reviews') { <ox-hrm-person-reviews [person]="own" /> }
                @case ('leave') { <ox-hrm-person-leave [person]="own" /> }
                @case ('pay') { <ox-hrm-pay [person]="own" /> }
                @case ('papers') { <ox-hrm-papers [person]="own" /> }
                @case ('tasks') { <ox-hrm-tasks [person]="own" /> }
                @case ('history') { <ox-hrm-history [person]="own" /> }
              }
            }
          </p-tabpanel>
        }
      </p-tabpanels>
    </p-tabs>
    <ox-hrm-picture [(person)]="picturing" />
  `,
  styles: [LOOK, `
    :host { display: block; }
    header { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem 1.25rem; }
    .picture { position: relative; flex: none; }
    .picture button { position: absolute; right: -0.125rem; bottom: -0.125rem; display: grid; width: 2rem; height: 2rem; padding: 0; place-items: center; border: 1px solid var(--p-content-border-color); border-radius: 50%; background: var(--p-content-background); color: inherit; cursor: pointer; }
    .picture button:hover { background: var(--p-content-hover-background); }
    header .grow { flex-basis: 18rem; }
    .facts { gap: 0.25rem 1rem; margin-top: 0.375rem; }
    .lead { gap: 0.375rem; }
    .about { display: block; max-width: 44rem; margin-top: 0.5rem; }
    .acts { flex: none; }
    a.p-button { text-decoration: none; }
    p-tabs { display: block; margin-top: 1rem; }
    p-tabs ::ng-deep :is(.p-tabpanels, .p-tabpanel) { display: block; }
    p-tabs ::ng-deep > .p-tabpanels { padding: 1.25rem 0 0; background: none; }
    .many { margin-inline-start: 0.375rem; padding: 0 0.375rem; border-radius: 1rem; background: var(--p-highlight-background); color: var(--p-highlight-color); font-size: 0.75rem; }
  `],
})
export class PersonView {
  protected readonly office = inject(Office);
  private readonly journal = inject(Journal);
  protected readonly staff = inject(Staff);
  private readonly tasks = inject(Tasks);
  readonly id = input.required<string>();
  protected readonly now = today();
  protected readonly short = shortDay;
  protected readonly picturing = signal<string | null>(null);
  protected readonly person = computed(() => this.staff.person(this.id()));
  protected readonly self = computed(() => this.id() === this.office.viewer());
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly gone = computed(() => !!this.person().left && this.person().left! < this.now);
  protected readonly length = computed(() => stay(this.person().started, this.gone() ? this.person().left! : this.now));
  protected readonly tabs = computed(() => TABS.filter(({ right }) => !right || this.staff.may(right, this.id())));
  /** The tab of the address, as long as this viewer may see it. */
  protected readonly tab = computed<Tab>(() => this.tabs().find(({ id }) => id === this.office.place().tab)?.id ?? 'about');
  protected readonly left = computed(() => this.tasks.about(this.id()).filter(({ done }) => !done).length);
  protected readonly tags = computed(() => {
    const { left, trial, until, contract } = this.person();
    const work = this.staff.may('work', this.id());
    return [
      ...(left ? [{ severity: 'danger', text: this.gone() ? `Left ${shortDay(left)}` : `Leaves ${shortDay(left)}` }] : []),
      ...(work && trial && trial >= this.now && !left ? [{ severity: 'info', text: `On trial until ${shortDay(trial)}` }] : []),
      ...(work && until && contract !== 'permanent' && !left ? [{ severity: 'secondary', text: `Contract until ${shortDay(until)}` }] : []),
    ];
  });
  protected readonly items = computed(() => {
    const { id, name, lead, left } = this.person();
    const first = firstName(name);
    const mine = this.journal.mayRead(id) && !!lead;
    return [
      ...(mine ? [{ label: this.self() ? 'Your 1-on-1s' : `1-on-1s with ${first}`, icon: 'pi pi-comments', command: () => this.go('journal') }] : []),
      ...(this.staff.may('work', id) && !this.gone() ? [{ label: this.self() ? 'Ask for leave…' : 'Put in leave…', icon: 'pi pi-calendar-plus', command: () => this.office.asking.set({ person: id }) }] : []),
      ...(this.staff.may('change', id) && !this.gone() ? [{ label: 'Change job, team or pay…', icon: 'pi pi-briefcase', command: () => this.office.changing.set(id) }] : []),
      { label: 'Copy the link', icon: 'pi pi-link', command: () => this.copy() },
      ...(this.staff.may('change', id) && !this.self() && !this.gone() ? [{ separator: true }, left ? { label: `${first} stays after all`, icon: 'pi pi-replay', command: () => this.staff.stay(id) } : { label: 'Leaves the company…', icon: 'pi pi-sign-out', command: () => this.office.leaving.set(id) }] : []),
    ];
  });

  protected go(tab: Tab): void {
    this.office.person(this.id(), tab === 'about' ? undefined : tab);
  }
  private async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(new URL(hrefOf(this.office.place()), location.href).href);
      this.office.say('The link is copied');
    } catch {
      this.office.say('The browser does not allow copying');
    }
  }
}
