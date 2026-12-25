import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { GoalsCard } from './goals-card';
import { LOOK } from './look';
import { Office } from './office';
import { PersonLink, PlaceLink, StateTag } from './parts';
import { ReviewCard } from './review-card';
import { type Stage, Reviews } from './reviews';
import { Staff } from './staff';
import { count, dayWord, longDay } from './words';

const STAGES: Readonly<Record<Stage, { readonly name: string; readonly severity: string }>> = {
  self: { name: 'Waits for them', severity: 'secondary' },
  lead: { name: 'Waits for the lead', severity: 'warn' },
  talk: { name: 'Talk to come', severity: 'info' },
  share: { name: 'Ready to share', severity: 'info' },
  done: { name: 'Shared', severity: 'success' },
};

/** The round of reviews: your own, and where everybody is that you lead. */
@Component({
  selector: 'ox-hrm-reviews',
  imports: [Button, GoalsCard, OxItemPicker, PersonLink, PlaceLink, ReviewCard, StateTag, TableModule],
  template: `
    @if (all().length) {
      <section class="stack">
        <div class="line wrap">
          <div class="grow round"><h2>{{ reviews.round.name }}</h2><p class="muted small">{{ shared() }} of {{ count(all().length, 'review') }} shared, until {{ day(reviews.round.due) }}</p></div>
          <ox-item-picker label="State" icon="pi pi-filter" multiple [searchable]="false" [items]="stages" [(selected)]="shown" />
          @if (late().length) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-bell" [label]="'Remind ' + count(late().length, 'person', 'people')" (onClick)="reviews.remind(late())" /> }
        </div>
        <div class="far" role="img" [attr.aria-label]="words()">@for (part of parts(); track part.id) { <span [class]="part.id" [style.flex-grow]="part.many"></span> }</div>
        <div class="box">
          <p-table dataKey="id" size="small" sortField="name" [sortOrder]="1" [value]="$any(rows())" [tableStyle]="{ 'min-width': '50rem' }">
            <ng-template #header><tr><th pSortableColumn="name">Name <p-sortIcon field="name" /></th><th>Lead</th><th pSortableColumn="stage">State <p-sortIcon field="stage" /></th><th class="end" pSortableColumn="self">Own marks <p-sortIcon field="self" /></th><th class="end" pSortableColumn="other">Marks of the lead <p-sortIcon field="other" /></th><th>Talk</th><th><span class="hidden">Open</span></th></tr></ng-template>
            <ng-template #body let-row><tr><td><ox-hrm-person small [id]="row.id" /></td><td><ox-hrm-person small bare [id]="row.lead" /></td><td><ox-hrm-state [state]="row.state" /></td><td class="end number">{{ row.self ?? '–' }}</td><td class="end number">{{ row.other ?? '–' }}</td><td class="small">{{ row.talk ? word(row.talk) : '–' }}</td><td class="end"><a class="link small strong" [oxPlace]="{ page: 'people', person: row.id, tab: 'reviews' }" [attr.aria-label]="(row.yours ? 'Write the review of ' : 'Open the review of ') + row.name">{{ row.yours ? 'Write' : 'Open' }}</a></td></tr></ng-template>
            <ng-template #emptymessage><tr><td colspan="7" class="muted">Nobody in this state.</td></tr></ng-template>
          </p-table>
        </div>
      </section>
    }
    <section class="stack">
      @if (all().length) { <h2 class="sub">Your own</h2> }
      @if (mine()) { <ox-hrm-review [person]="staff.me()" /> }
      <ox-hrm-goals [person]="staff.me()" />
    </section>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
    .box { overflow: auto; }
    .round { flex-basis: 14rem; }
    .end { text-align: end; }
    .far { display: flex; gap: 2px; height: 0.5rem; border-radius: 1rem; overflow: hidden; }
    .far span { min-width: 0.25rem; background: var(--p-content-border-color); }
    .far .done { background: var(--p-primary-color); }
    .far :is(.talk, .share) { background: color-mix(in srgb, var(--p-primary-color) 55%, var(--p-content-background)); }
    .far .lead { background: color-mix(in srgb, var(--p-primary-color) 28%, var(--p-content-background)); }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `],
})
export class ReviewsPage {
  protected readonly office = inject(Office);
  protected readonly reviews = inject(Reviews);
  protected readonly staff = inject(Staff);
  protected readonly stages = Object.entries(STAGES).map(([id, { name }]) => ({ id, label: name }));
  protected readonly count = count;
  protected readonly day = longDay;
  protected readonly word = dayWord;
  protected readonly shown = signal<string[]>([]);
  protected readonly mine = computed(() => this.reviews.due().some(({ person }) => person === this.office.viewer()));
  protected readonly all = computed(() => this.reviews.due().filter(({ person }) => person !== this.office.viewer() && this.staff.may('work', person)).map((review) => {
    const stage = this.reviews.stage(review);
    return { id: review.person, name: this.staff.person(review.person).name, lead: this.staff.person(review.person).lead, stage, state: STAGES[stage], self: review.self.sent ? this.reviews.mark(review.self) : null, other: review.other.sent ? this.reviews.mark(review.other) : null, talk: review.talk, yours: stage === 'lead' && this.staff.person(review.person).lead === this.office.viewer() };
  }));
  protected readonly rows = computed(() => this.all().filter(({ stage }) => !this.shown().length || this.shown().includes(stage)));
  protected readonly shared = computed(() => this.all().filter(({ stage }) => stage === 'done').length);
  protected readonly late = computed(() => this.all().filter(({ stage }) => stage === 'self').map(({ id }) => id));
  protected readonly parts = computed(() => (['done', 'share', 'talk', 'lead', 'self'] as const).map((id) => ({ id, many: this.all().filter(({ stage }) => stage === id).length })).filter(({ many }) => many));
  protected readonly words = computed(() => this.parts().map(({ id, many }) => `${STAGES[id].name}: ${many}`).join(', '));
}
