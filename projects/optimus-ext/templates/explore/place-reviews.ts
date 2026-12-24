import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Rating } from '@openng/optimus-ui/rating';
import { Select } from '@openng/optimus-ui/select';
import { OX_DENSE_TOGGLEBUTTON } from 'optimus-ext/dense-togglebutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxNameColor } from 'optimus-ext/name-color';
import { ME, type Spot, topicsOf } from './data';
import { LOOK } from './look';
import { scoreOf } from './model';
import { Places } from './places';
import { ReviewForm } from './review-form';

/** What people say: the stars in bars, the words that come back, and every review to search and sort. */
@Component({
  selector: 'ox-explore-reviews',
  imports: [Avatar, Button, DatePipe, FormsModule, IconField, InputIcon, InputText, OX_DENSE_TOGGLEBUTTON, OxEmptyState, OxNameColor, Rating, ReviewForm, Select],
  template: `
    @let it = spot();
    @if (score().count) {
      <div class="score">
        <span class="mean"><strong>{{ score().mean.toFixed(1) }}</strong><p-rating readonly [ngModel]="round(score().mean)" [ariaLabel]="score().mean.toFixed(1) + ' stars'" /><span class="muted">{{ score().count.toLocaleString('en') }} reviews</span></span>
        <div class="bars">
          @for (part of score().parts; track $index) {
            <button type="button" [attr.aria-pressed]="only() === 5 - $index" [attr.aria-label]="'Only ' + (5 - $index) + ' stars, ' + (part * 100).toFixed(0) + '%'" (click)="only.set(only() === 5 - $index ? null : 5 - $index)"><span>{{ 5 - $index }}</span><span class="bar"><span [style.width.%]="part * 100"></span></span></button>
          }
        </div>
      </div>
    }
    @if (writing()) {
      <ox-explore-review-form [spot]="it" (onClose)="writing.set(false)" />
    } @else if (!mine()) {
      <p-button class="write" severity="secondary" [outlined]="true" size="small" icon="pi pi-pencil" label="Write a review" (onClick)="writing.set(true)" />
    }
    @if (it.data.reviews.length) {
      <div class="line tools">
        <p-iconfield class="grow"><p-inputicon class="pi pi-search" /><input pInputText pSize="small" type="search" placeholder="Search reviews" aria-label="Search the reviews" [ngModel]="words()" (ngModelChange)="words.set($event)" /></p-iconfield>
        <p-select size="small" ariaLabel="Order" [options]="sorts" optionLabel="label" optionValue="value" [ngModel]="sort()" (ngModelChange)="sort.set($event)" />
      </div>
      @if (topics().length) {
        <div class="line">
          @for (topic of topics(); track topic.word) {
            <p-togglebutton oxDense [onLabel]="topic.label" [offLabel]="topic.label" [ngModel]="words() === topic.word" (ngModelChange)="words.set($event ? topic.word : '')" />
          }
        </div>
      }
    }
    @for (review of shown(); track review.id) {
      <article>
        <div class="line who">
          <p-avatar shape="circle" [label]="review.author.charAt(0)" [oxNameColor]="review.author" aria-hidden="true" />
          <span class="text"><strong>{{ review.author }}</strong><span class="muted"><span class="sr">{{ review.stars }} stars</span>@for (star of [1, 2, 3, 4, 5]; track star) {<i class="pi" [class.pi-star-fill]="star <= review.stars" [class.pi-star]="star > review.stars" aria-hidden="true"></i>} {{ review.at | date: 'd MMM y' }}</span></span>
          @if (review.author === me) {
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" ariaLabel="Change your review" (onClick)="writing.set(true)" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Delete your review" (onClick)="places.removeReview(it.id)" />
          }
        </div>
        @if (review.text) { <p>{{ review.text }}</p> }
        @if (review.photos?.length) {
          <div class="photos">
            @for (photo of review.photos; track photo.id; let index = $index) {
              <button type="button" [attr.aria-label]="'Photo ' + (index + 1) + ' by ' + review.author" (click)="places.viewing.set({ title: it.title, photos: review.photos!, index })"><img [src]="photo.src" alt="" /></button>
            }
          </div>
        }
        @if (review.reply) { <div class="reply"><strong>Reply from the owner</strong><p>{{ review.reply }}</p></div> }
        @if (review.author !== me) {
          <p-button size="small" severity="secondary" [text]="true" [icon]="places.helpful().has(review.id) ? 'pi pi-thumbs-up-fill' : 'pi pi-thumbs-up'" [label]="'Helpful' + (thanks(review) ? ' (' + thanks(review) + ')' : '')" [pt]="{ root: { 'aria-pressed': places.helpful().has(review.id) } }" (onClick)="places.thank(review.id)" />
        }
      </article>
    } @empty {
      @if (it.data.reviews.length) { <ox-empty-state compact kind="no-results" title="No review says that" text="" (onAction)="clear()" /> }
      @else if (!writing()) { <ox-empty-state compact icon="pi pi-star" title="No reviews yet" text="Yours can be the first." /> }
    }
  `,
  styles: [LOOK, `
    .score { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 1.25rem; }
    .mean { display: grid; justify-items: center; gap: 0.25rem; }
    .mean strong { font-size: 2.25rem; font-weight: 600; line-height: 1; }
    .bars { display: grid; }
    .bars button { display: flex; align-items: center; gap: 0.5rem; padding: 0.1875rem 0.25rem; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.75rem; cursor: pointer; }
    .bars button:hover, .bars button[aria-pressed='true'] { background: var(--p-content-hover-background); color: inherit; }
    .bars button:focus-visible { outline: 2px solid var(--p-primary-color); }
    .bar { flex: 1; height: 0.5rem; overflow: hidden; border-radius: var(--p-content-border-radius); background: var(--p-content-border-color); }
    .bar span { display: block; height: 100%; background: var(--p-primary-color); }
    .tools input { box-sizing: border-box; width: 100%; }
    .tools p-iconfield { flex: 1 1 9rem; }
    article { display: grid; justify-items: start; gap: 0.5rem; padding: 0.875rem 0; border-top: 1px solid var(--p-content-border-color); }
    .who { flex-wrap: nowrap; width: 100%; }
    .who strong { font-weight: 500; }
    .who .pi-star-fill { color: var(--p-amber-500); }
    .who .muted i { margin-inline-end: 0.125rem; font-size: 0.75rem; }
    .photos { display: flex; gap: 0.375rem; }
    .photos button { overflow: hidden; width: 5rem; height: 5rem; padding: 0; border: 0; border-radius: var(--p-content-border-radius); cursor: pointer; }
    .photos button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .photos img { width: 100%; height: 100%; object-fit: cover; }
    .reply { padding: 0.625rem 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); font-size: 0.875rem; }
    .reply strong { font-weight: 600; }
    article > p-button { margin-inline-start: -0.5rem; }
    .sr { position: absolute; overflow: hidden; width: 1px; height: 1px; clip-path: inset(50%); }
  `],
})
export class PlaceReviews {
  protected readonly places = inject(Places);
  readonly spot = input.required<Spot>();
  private readonly id = computed(() => this.spot().id);
  protected readonly me = ME;
  protected readonly round = Math.round;
  protected readonly sorts = [{ value: 'new', label: 'Newest' }, { value: 'useful', label: 'Most helpful' }, { value: 'high', label: 'Best first' }, { value: 'low', label: 'Worst first' }];
  protected readonly sort = linkedSignal({ source: this.id, computation: () => 'new' });
  protected readonly words = linkedSignal({ source: this.id, computation: () => '' });
  protected readonly only = linkedSignal<string, number | null>({ source: this.id, computation: () => null });
  /** Open again when there is an unsent review for this place. */
  protected readonly writing = linkedSignal({ source: this.id, computation: (id) => id in this.places.drafts() });
  protected readonly mine = computed(() => this.places.own(this.spot()));
  protected readonly score = computed(() => scoreOf(this.spot().data));
  protected readonly topics = computed(() =>
    topicsOf(this.spot().category)
      .map((word) => ({ word, count: this.spot().data.reviews.filter((review) => review.text.toLowerCase().includes(word)).length }))
      .filter(({ count }) => count)
      .map(({ word, count }) => ({ word, label: `${word} ${count}` })),
  );
  protected readonly shown = computed(() => {
    const [words, only, sort] = [this.words().trim().toLowerCase(), this.only(), this.sort()];
    return this.spot().data.reviews
      .filter((review) => (!only || review.stars === only) && `${review.text} ${review.author} ${review.reply ?? ''}`.toLowerCase().includes(words) && !(this.writing() && review.author === ME))
      .sort((a, b) => Number(b.author === ME) - Number(a.author === ME) || { new: b.at.localeCompare(a.at), useful: b.helpful - a.helpful, high: b.stars - a.stars, low: a.stars - b.stars }[sort]!);
  });

  protected thanks(review: { readonly id: string; readonly helpful: number }): number {
    return review.helpful + Number(this.places.helpful().has(review.id));
  }

  protected clear(): void {
    this.words.set('');
    this.only.set(null);
  }
}
