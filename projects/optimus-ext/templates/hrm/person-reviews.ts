import { Component, computed, inject, input } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { GoalsCard } from './goals-card';
import { LOOK } from './look';
import type { Person } from './model';
import { ReviewCard } from './review-card';
import { Reviews } from './reviews';
import { firstName } from './words';

/** The review of this round and the goals at work. */
@Component({
  selector: 'ox-hrm-person-reviews',
  imports: [GoalsCard, OxEmptyState, ReviewCard],
  template: `@if (due()) { <ox-hrm-review [person]="person()" /> } @else { <ox-empty-state compact icon="pi pi-star" title="No review this time" [text]="person().lead ? first() + ' is here too short for a review.' : 'Nobody leads ' + first() + ', so nobody writes a review.'" [showActionButton]="false" /> }<ox-hrm-goals [person]="person()" />`,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }`],
})
export class PersonReviews {
  private readonly reviews = inject(Reviews);
  readonly person = input.required<Person>();
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly due = computed(() => this.reviews.due().some(({ person }) => person === this.person().id));
}
