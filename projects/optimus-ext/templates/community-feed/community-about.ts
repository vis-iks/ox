import { Component, computed, inject, input, output } from '@angular/core';
import { AccordionModule } from '@openng/optimus-ui/accordion';
import { DAY, short } from './model';
import { Mark, PersonName } from './parts';
import { Feed } from './store';

/** What a community is about, how big it is, its rules, labels and moderators. */
@Component({
  selector: 'ox-community-feed-about',
  imports: [AccordionModule, Mark, PersonName],
  template: `
    @if (own(); as own) {
      <section>
        <button type="button" class="name" (click)="feed.go({ page: 'community', id: own.id })"><ox-community-feed-mark [id]="own.id" /><h2>{{ own.name }}</h2></button>
        <p>{{ own.about }}</p>
        <dl><div><dt>Members</dt><dd>{{ members() }}</dd></div><div><dt>Here now</dt><dd>{{ own.online.toLocaleString('en') }}</dd></div><div><dt>Since</dt><dd>{{ since() }}</dd></div></dl>
        @if (own.closed) { <p class="muted"><i class="pi pi-lock" aria-hidden="true"></i> Only members can post.</p> }
      </section>
      @if (own.flairs.length) {
        <section><h3>Posts about</h3><div class="flairs">@for (flair of own.flairs; track flair.id) { <button type="button" [style.--tint]="flair.color" (click)="onFlair.emit(flair.id)">{{ flair.label }}</button> }</div></section>
      }
      @if (own.rules.length) {
        <section><h3>Rules</h3>
          <p-accordion [multiple]="true">@for (rule of own.rules; track rule.title; let i = $index) { <p-accordion-panel [value]="i"><p-accordion-header>{{ i + 1 }}. {{ rule.title }}</p-accordion-header><p-accordion-content>{{ rule.text }}</p-accordion-content></p-accordion-panel> }</p-accordion>
        </section>
      }
      <section><h3>Moderators</h3><ul>@for (name of own.moderators; track name) { <li><i class="pi pi-shield" aria-hidden="true"></i><ox-community-feed-person [name]="name" /></li> }</ul></section>
    }
  `,
  styles: `
    :host { display: grid; gap: 1.5rem; }
    section { display: grid; gap: 0.625rem; }
    h2 { margin: 0; font-size: 1.125rem; font-weight: 600; }
    h3 { margin: 0; font-size: 0.875rem; font-weight: 600; }
    p { margin: 0; line-height: 1.5; }
    .name { display: flex; align-items: center; gap: 0.625rem; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .name:hover { color: var(--p-primary-color); }
    .name:focus-visible, .flairs button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    dl { display: flex; gap: 1.5rem; margin: 0; }
    dt, .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dd { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; }
    .flairs { display: flex; flex-wrap: wrap; gap: 0.375rem; }
    .flairs button { padding: 0.125rem 0.75rem; border: 0; border-radius: 1rem; background: color-mix(in srgb, var(--tint), transparent 86%); color: color-mix(in srgb, var(--tint), var(--p-text-color) 45%); font: inherit; font-size: 0.875rem; cursor: pointer; }
    .flairs button:hover { background: color-mix(in srgb, var(--tint), transparent 76%); }
    p-accordion { --p-accordion-header-padding: 0.625rem 0; --p-accordion-content-padding: 0 0 0.75rem; --p-accordion-header-background: transparent; --p-accordion-header-hover-background: transparent; --p-accordion-header-active-background: transparent; --p-accordion-header-active-hover-background: transparent; --p-accordion-content-background: transparent; --p-accordion-content-color: var(--p-text-muted-color); }
    ul { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.5rem; }
    li i { color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class CommunityAbout {
  protected readonly feed = inject(Feed);
  readonly id = input.required<string>();
  readonly onFlair = output<string>();
  protected readonly own = computed(() => this.feed.community(this.id()));
  protected readonly members = computed(() => short((this.own()?.members ?? 0) + (this.id() in this.feed.joined() ? 1 : 0)));
  protected readonly since = computed(() => new Date(Date.now() - (this.own()?.made ?? 0) * DAY).getFullYear());
}

/** Beside a feed: where you were, and what you could join. */
@Component({
  selector: 'ox-community-feed-discover',
  imports: [Mark],
  template: `
    @if (seen().length) {
      <section><h3>You read these</h3><ul>@for (post of seen(); track post.id) { <li><button type="button" class="post" (click)="feed.go({ page: 'post', id: post.id })"><span>{{ post.title }}</span><span class="muted">{{ feed.community(post.community)?.name }}, {{ post.comments.length }} comments</span></button></li> }</ul></section>
    }
    @if (others().length) {
      <section><h3>You may like</h3><ul>
        @for (own of others(); track own.id) {
          <li><ox-community-feed-mark size="2.25rem" [id]="own.id" /><button type="button" class="post" (click)="feed.go({ page: 'community', id: own.id })"><span>{{ own.name }}</span><span class="muted">{{ feed.members(own.id) }}</span></button><button type="button" class="join" [attr.aria-label]="'Join ' + own.name" (click)="feed.join(own.id)">Join</button></li>
        }
      </ul></section>
    }
  `,
  styles: `
    :host { display: grid; gap: 1.5rem; }
    section { display: grid; gap: 0.625rem; }
    h3 { margin: 0; font-size: 0.875rem; font-weight: 600; }
    ul { display: grid; gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.75rem; }
    button { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:hover { color: var(--p-primary-color); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .post { display: grid; flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .join { color: var(--p-primary-color); font-weight: 600; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class Discover {
  protected readonly feed = inject(Feed);
  protected readonly seen = computed(() => this.feed.posts().filter((post) => post.seen && this.feed.visible(post)).slice(0, 4));
  protected readonly others = computed(() => this.feed.communities().filter((own) => !(own.id in this.feed.joined())).sort((a, b) => b.members - a.members).slice(0, 4));
}
