import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Card } from './card';
import { PROFILES } from './data';
import { STANDINGS, fit, gapsFor, standing } from './growth';
import { LOOK } from './look';
import type { Growth, Person } from './model';
import { GROWTH_ROOM, GROWTH_WHEN, LEVELS } from './names';
import { Office } from './office';
import { Staff } from './staff';
import { count, firstName } from './words';

const START: Growth = { next: '', when: 'year', room: 2, text: '' };

/** How somebody can go on: the job after this one, what is still missing for it, and how far they can go. */
@Component({
  selector: 'ox-hrm-growth',
  imports: [Button, Card, Dialog, FormsModule, Select, SelectButton, Tag, Textarea],
  template: `
    @let own = person();
    <ox-hrm-card title="The next step">
      @if (lead()) { <p-button acts size="small" severity="secondary" [text]="true" [label]="own.growth ? 'Change' : 'Add'" [ariaLabel]="(own.growth ? 'Change' : 'Add') + ' the next step'" (onClick)="edit()" /> }
      @if (own.growth; as growth) {
        <div class="line wrap"><span class="next strong">{{ growth.next }}</span><p-tag [severity]="growth.when === 'now' ? 'success' : growth.when === 'year' ? 'info' : 'secondary'" [value]="when[growth.when]" /><span class="grow"></span>@if (gaps().length) { <span class="number small muted">{{ fits() }}% there</span> }</div>
        @if (gaps().length) {
          <span class="track" aria-hidden="true"><span [style.width.%]="fits()"></span></span>
          @if (missing().length) {
            <h4 class="small muted">Still to learn</h4>
            <ul>@for (gap of missing(); track gap.skill) { <li><span class="grow"><span class="strong">{{ gap.skill }}</span><span class="small muted block">{{ words[gap.level] }}, has to be: {{ words[gap.need].toLowerCase() }}</span></span>@if (work()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-book" label="Find a course" [ariaLabel]="'Find a course for ' + gap.skill" (onClick)="learn.set(gap.skill)" /> }</li> }</ul>
          } @else { <p class="small muted">Can do everything that job asks.</p> }
        }
        @if (lead()) {
          <dl class="small"><dt>Now</dt><dd>{{ standings[stands()] }}</dd><dt>How far</dt><dd>{{ room[growth.room] }}</dd></dl>
          @if (growth.text) { <p class="small">{{ growth.text }}</p> }
          <p class="small muted note"><i class="pi pi-lock" aria-hidden="true"></i>{{ first() }} sees the job and what is still to learn, not how far you think they can go.</p>
        }
      } @else { <p class="small muted">Nothing planned yet.</p> }
    </ox-hrm-card>
    <p-dialog closeAriaLabel="Close" [header]="'The next step of ' + own.name" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [(visible)]="open">
      <div class="stack">
        <div class="field"><label for="hrm-next">Job after this one</label><p-select inputId="hrm-next" fluid appendTo="body" [filter]="true" [options]="jobs" [ngModel]="draft().next || null" (ngModelChange)="set({ next: $event })" /></div>
        <div class="field"><span class="label" id="hrm-when">When</span><p-selectbutton size="small" ariaLabelledBy="hrm-when" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(whens)" [ngModel]="draft().when" (ngModelChange)="set({ when: $event })" /></div>
        <div class="field"><span class="label" id="hrm-room">How far they can go</span><p-selectbutton size="small" ariaLabelledBy="hrm-room" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(rooms)" [ngModel]="draft().room" (ngModelChange)="set({ room: $event })" /></div>
        <div class="field"><label for="hrm-why">Why you think so</label><textarea pTextarea id="hrm-why" rows="3" [ngModel]="draft().text" (ngModelChange)="set({ text: $event })"></textarea></div>
      </div>
      <ng-template #footer>@if (own.growth) { <p-button severity="secondary" [text]="true" label="Take off" (onClick)="save(null)" /><span class="grow"></span> }<p-button severity="secondary" [text]="true" label="Cancel" (onClick)="open.set(false)" /><p-button label="Save" [disabled]="!draft().next" (onClick)="save(draft())" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .next { font-size: 1.125rem; }
    .track { display: block; height: 0.5rem; margin-top: 0.75rem; border-radius: 1rem; background: var(--p-content-border-color); overflow: hidden; }
    .track span { display: block; height: 100%; border-radius: inherit; background: var(--p-primary-color); }
    h4 { margin: 1rem 0 0.25rem; font-weight: 400; }
    li { display: flex; align-items: center; gap: 0.5rem; padding: 0.375rem 0; }
    .block { display: block; }
    dl { display: grid; grid-template-columns: 5rem minmax(0, 1fr); gap: 0.25rem 0.5rem; margin: 1rem 0 0.5rem; padding-top: 1rem; border-top: 1px solid var(--p-content-border-color); }
    dt { color: var(--p-text-muted-color); }
    .note { display: flex; align-items: baseline; gap: 0.5rem; margin-top: 0.625rem; }
    .note i { font-size: 0.75rem; }
    .label { font-size: 0.875rem; font-weight: 500; }
  `],
})
export class GrowthCard {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  /** The skill to look for a course for; the card with the courses opens its form with it. */
  readonly learn = signal<string | null>(null);
  protected readonly when = GROWTH_WHEN;
  protected readonly room = GROWTH_ROOM;
  protected readonly words = LEVELS;
  protected readonly standings = STANDINGS;
  protected readonly jobs = Object.keys(PROFILES).sort();
  protected readonly whens = Object.entries(GROWTH_WHEN).map(([id, name]) => ({ id, name }));
  protected readonly rooms = [1, 2, 3].map((id) => ({ id, name: GROWTH_ROOM[id] }));
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly work = computed(() => this.staff.may('work', this.person().id));
  /** Whoever leads them, and the office. Nobody reads this about themselves. */
  protected readonly lead = computed(() => this.work() && this.person().id !== this.office.viewer());
  protected readonly gaps = computed(() => gapsFor(this.person(), this.person().growth?.next ?? ''));
  protected readonly missing = computed(() => this.gaps().filter(({ level, need }) => level < need).sort((a, b) => b.need - b.level - (a.need - a.level)));
  protected readonly fits = computed(() => fit(this.person(), this.person().growth?.next ?? ''));
  protected readonly stands = computed(() => standing(this.person()));
  protected readonly open = signal(false);
  protected readonly draft = signal<Growth>(START);
  protected readonly many = count;

  protected edit(): void {
    this.draft.set(this.person().growth ?? START);
    this.open.set(true);
  }
  protected set(patch: Partial<Growth>): void {
    this.draft.update((own) => ({ ...own, ...patch }));
  }
  protected save(growth: Growth | null): void {
    this.open.set(false);
    this.staff.own(this.person().id, { growth }, growth ? `Next step: ${growth.next}` : 'The next step is off');
  }
}
