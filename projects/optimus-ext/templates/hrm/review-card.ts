import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Card } from './card';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { ReviewForm } from './review-form';
import { type Stage, Reviews } from './reviews';
import { Staff } from './staff';
import { firstName, isoDay, longDay, toDate } from './words';

const STAGES: readonly { readonly id: Stage; readonly name: string }[] = [{ id: 'self', name: 'Own view' }, { id: 'lead', name: 'View of the lead' }, { id: 'talk', name: 'Talk' }, { id: 'share', name: 'Shared' }];

/** The review of this round, both sides beside each other. What the lead wrote stays closed until they share it. */
@Component({
  selector: 'ox-hrm-review',
  imports: [Button, Card, DatePicker, FormsModule, ReviewForm],
  template: `
    <ox-hrm-card flush [title]="reviews.round.name + ', until ' + day(reviews.round.due)">
      <ol class="steps">@for (own of stages; track own.id; let at = $index) { <li [class.done]="at < step()" [class.now]="at === step()" [attr.aria-current]="at === step() ? 'step' : null"><span class="dot">@if (at < step()) { <i class="pi pi-check" aria-hidden="true"></i> } @else { {{ at + 1 }} }</span><span class="small">{{ own.name }}</span></li> }</ol>
      <div class="sides">
        <section><h4>{{ self() ? 'What you think' : 'What ' + first() + ' thinks' }}</h4>
          @if (self() || review().self.sent) { <ox-hrm-review-form side="self" [person]="person().id" [editable]="self() && !review().self.sent" /> }
          @else { <p class="small muted">Not sent yet.</p><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-bell" label="Remind them" (onClick)="reviews.remind([person().id])" /> }
        </section>
        <section><h4>{{ mine() ? 'What you think' : 'What ' + lead() + ' thinks' }}</h4>
          @if (mine() || (review().other.sent && reviews.maySee(review()))) { <ox-hrm-review-form side="other" [person]="person().id" [editable]="mine() && !review().other.sent" /> }
          @else { <p class="small muted">{{ review().other.sent ? 'Written, and you read it after the talk.' : 'Not written yet.' }}</p> }
        </section>
      </div>
      @if (review().self.sent && review().other.sent && !review().shared) {
        <footer>
          @if (mine() || hr()) { <label class="small" for="hrm-review-talk">Talk about it on</label><p-datepicker inputId="hrm-review-talk" class="day" size="small" appendTo="body" dateFormat="d M yy" [ngModel]="review().talk ? date(review().talk!) : null" (ngModelChange)="$event && reviews.plan(person().id, iso($event))" /><span class="grow"></span><p-button size="small" icon="pi pi-share-alt" [label]="'Share with ' + first()" (onClick)="reviews.share(person().id)" /> }
          @else { <span class="small muted">{{ review().talk ? 'You talk about it on ' + day(review().talk!) : 'No day for the talk yet' }}</span> }
        </footer>
      }
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .steps { display: flex; gap: 0.5rem 1.5rem; flex-wrap: wrap; padding: 0.875rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .steps li { display: flex; align-items: center; gap: 0.5rem; color: var(--p-text-muted-color); }
    .dot { display: grid; width: 1.5rem; height: 1.5rem; place-items: center; border: 1px solid var(--p-content-border-color); border-radius: 50%; box-sizing: border-box; font-size: 0.75rem; }
    .dot i { font-size: 0.6875rem; }
    .done .dot { border-color: var(--p-primary-color); background: var(--p-primary-color); color: var(--p-primary-contrast-color); }
    .now { color: var(--p-text-color) !important; font-weight: 600; }
    .now .dot { border-color: var(--p-primary-color); color: var(--p-primary-color); }
    .sides { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    section { padding: 1rem; }
    section + section { border-inline-start: 1px solid var(--p-content-border-color); }
    section > p { margin-bottom: 0.75rem; }
    h4 { margin-bottom: 1rem; font-size: 1rem; font-weight: 600; }
    footer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    .day { width: 9rem; }
    @container (max-width: 52rem) { .sides { grid-template-columns: minmax(0, 1fr); } section + section { border: 0; border-top: 1px solid var(--p-content-border-color); } }
  `],
})
export class ReviewCard {
  private readonly office = inject(Office);
  protected readonly reviews = inject(Reviews);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly stages = STAGES;
  protected readonly day = longDay;
  protected readonly date = toDate;
  protected readonly iso = isoDay;
  protected readonly review = computed(() => this.reviews.of(this.person().id));
  protected readonly step = computed(() => ({ self: 0, lead: 1, talk: 2, share: 3, done: 4 })[this.reviews.stage(this.review())]);
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly mine = computed(() => this.person().lead === this.office.viewer());
  protected readonly hr = computed(() => this.office.access() === 'hr' && !this.self());
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly lead = computed(() => firstName(this.staff.person(this.person().lead).name));
}
