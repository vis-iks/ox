import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { Tag } from '@openng/optimus-ui/tag';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxNameColor } from 'optimus-ext/name-color';
import { Drafts } from './drafts';
import { type Level, type UserTab, excerpt } from './model';
import { Ago, Labels, LevelPicker } from './parts';
import { BADGES, ME, personOf } from './people';
import { Forum } from './store';

/** Somebody's page: what they did, what they wrote and which badges they have. Yours also has your preferences. */
@Component({
  selector: 'ox-forum-user',
  imports: [Ago, Avatar, Button, FormsModule, InputText, Labels, LevelPicker, OxEmptyState, OxNameColor, TabsModule, Tag, ToggleSwitch],
  template: `
    @let who = person();
    <header>
      <p-avatar shape="circle" size="xlarge" [label]="who.name.charAt(0)" [oxNameColor]="who.name" aria-hidden="true" />
      <div>
        <h1>{{ who.name }} @if (who.title) { <p-tag severity="secondary" [value]="who.title" /> }</h1>
        <span class="muted">&#64;{{ who.handle }}, {{ who.place }}, last here {{ who.seen === 0 ? 'today' : who.seen === 1 ? 'yesterday' : who.seen + ' days ago' }}</span>
        <p>{{ mine() ? forum.signature() : who.about }}</p>
      </div>
      @if (!mine()) { <p-button icon="pi pi-envelope" severity="secondary" label="Message" (onClick)="drafts.newMessage([who.name])" /> }
    </header>
    <p-tabs [value]="tab()">
      <p-tablist>
        @for (own of tabs(); track own.id) { <p-tab [value]="own.id" (click)="forum.go({ page: 'user', name: name(), tab: own.id })">{{ own.label }}</p-tab> }
      </p-tablist>
    </p-tabs>
    @switch (tab()) {
      @case ('summary') {
        <dl>@for (own of numbers(); track own.label) { <div><dt>{{ own.label }}</dt><dd>{{ own.value }}</dd></div> }</dl>
        <div class="two">
          <section><h2>Best liked</h2>
            <ul>@for (own of best(); track own.post.id) { <li><button type="button" class="title" (click)="forum.go({ page: 'topic', id: own.topic.id, post: own.post.id })">{{ part(own.post.html, 70) }}</button><span class="muted likes"><i class="pi pi-heart" aria-hidden="true"></i> {{ own.post.likes.length }}</span></li> } @empty { <li class="muted">Nothing yet.</li> }</ul>
          </section>
          <section><h2>Topics started</h2>
            <ul>@for (own of started(); track own.id) { <li><button type="button" class="title" (click)="forum.go({ page: 'topic', id: own.id })">{{ own.title }}</button><ox-forum-ago class="muted" [at]="own.posts[0].at" /></li> } @empty { <li class="muted">Nothing yet.</li> }</ul>
          </section>
        </div>
      }
      @case ('activity') {
        <ul class="posts">
          @for (own of written(); track own.post.id) {
            <li><button type="button" class="title" (click)="forum.go({ page: 'topic', id: own.topic.id, post: own.post.id })">{{ own.topic.title }}</button><p>{{ part(own.post.html) }}</p><span class="under muted"><ox-forum-labels [category]="own.topic.category" /><ox-forum-ago [at]="own.post.at" /></span></li>
          }
        </ul>
        @if (!written().length) { <ox-empty-state icon="pi pi-comments" [title]="mine() ? 'You did not write yet' : 'Nothing written yet'" text="Posts and answers come here." [showActionButton]="false" /> }
      }
      @case ('badges') {
        <ul class="badges">@for (own of badges(); track own.id) { <li><i [class]="own.icon" aria-hidden="true"></i><span><strong>{{ own.name }}</strong><span class="muted">{{ own.text }}</span></span></li> }</ul>
        @if (!badges().length) { <ox-empty-state icon="pi pi-trophy" title="No badges yet" text="The first one comes with the first loaf." actionLabel="See every badge" (onAction)="forum.go({ page: 'badges' })" /> } @else { <p-button size="small" severity="secondary" [text]="true" label="See every badge" (onClick)="forum.go({ page: 'badges' })" /> }
      }
      @case ('preferences') {
        <div class="form">
          <label for="forum-about">About you</label>
          <input pInputText id="forum-about" fluid maxlength="120" [ngModel]="forum.signature()" (ngModelChange)="forum.signature.set($event)" />
          <label class="switch"><p-toggleswitch [ngModel]="forum.settings().mail" (ngModelChange)="set({ mail: $event })" /><span>Mail me when somebody answers and I am not here</span></label>
          <label class="switch"><p-toggleswitch [ngModel]="forum.settings().quotes" (ngModelChange)="set({ quotes: $event })" /><span>Tell me when somebody quotes me</span></label>
          <h2>Categories</h2>
          @for (own of forum.categories; track own.id) {
            <div class="level"><span><span class="dot" [style.background]="own.color"></span>{{ own.name }}</span><ox-forum-level [level]="forum.levels()[own.id] ?? 'normal'" [change]="levelers[own.id]" /></div>
          }
          <p class="muted">Changes are saved as you make them.</p>
        </div>
      }
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; max-width: 60rem; margin: 0 auto; padding: 1.5rem 1.5rem 5rem; }
    header { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
    header > div { flex: 1 1 14rem; min-width: 0; }
    header p-button { margin-inline-start: auto; }
    h1 { display: flex; flex-wrap: wrap; align-items: center; gap: 0.625rem; margin: 0; font-size: 1.375rem; font-weight: 600; }
    h2 { margin: 0; font-size: 1.125rem; font-weight: 600; }
    p { margin: 0.375rem 0 0; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr)); gap: 1rem; margin: 0; }
    dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dd { margin: 0; font-size: 1.375rem; font-weight: 600; font-variant-numeric: tabular-nums; }
    .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: 1.5rem 3rem; }
    .two section { display: grid; align-content: start; gap: 0.5rem; }
    ul { display: grid; margin: 0; padding: 0; list-style: none; }
    .two li { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; padding: 0.5rem 0; border-top: 1px solid var(--p-content-border-color); }
    .likes { white-space: nowrap; }
    .title { min-width: 0; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
    .title:hover { color: var(--p-primary-color); }
    .title:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .posts li { display: grid; justify-items: start; gap: 0.25rem; padding: 0.875rem 0; border-bottom: 1px solid var(--p-content-border-color); }
    .posts p { margin: 0; line-height: 1.5; }
    .posts .title { font-weight: 600; }
    .under { display: flex; gap: 1rem; }
    .badges { grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); gap: 0.75rem; }
    .badges li { display: flex; align-items: center; gap: 0.875rem; padding: 0.875rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .badges li > span { display: grid; }
    .badges i { color: var(--p-primary-color); font-size: 1.25rem; }
    :host > p-button { justify-self: start; }
    .form { display: grid; gap: 0.75rem; max-width: 34rem; }
    .form > label:first-child { font-weight: 500; }
    .form h2 { margin-top: 1rem; }
    .switch, .level { display: flex; align-items: center; gap: 0.75rem; }
    .level { justify-content: space-between; }
    .level > span { display: inline-flex; align-items: center; gap: 0.5rem; }
    .dot { width: 0.625rem; height: 0.625rem; border-radius: 2px; }
    @media (max-width: 40rem) { :host { padding: 0.875rem 0.875rem 5rem; } }
  `,
})
export class UserPage {
  protected readonly forum = inject(Forum);
  protected readonly drafts = inject(Drafts);
  readonly name = input.required<string>();
  readonly tab = input.required<UserTab>();
  protected readonly mine = computed(() => this.name() === ME);
  protected readonly person = computed(() => personOf(this.name()));
  protected readonly tabs = computed<readonly { readonly id: UserTab; readonly label: string }[]>(() => [{ id: 'summary', label: 'Summary' }, { id: 'activity', label: 'Activity' }, { id: 'badges', label: 'Badges' }, ...(this.mine() ? [{ id: 'preferences' as const, label: 'Preferences' }] : [])]);
  protected readonly written = computed(() => this.forum.open().flatMap((topic) => topic.posts.filter((post) => post.author === this.name() && !post.deed && !post.deletedBy).map((post) => ({ topic, post }))).sort((a, b) => b.post.at - a.post.at));
  protected readonly best = computed(() => [...this.written()].sort((a, b) => b.post.likes.length - a.post.likes.length).filter((own) => own.post.likes.length).slice(0, 5));
  protected readonly started = computed(() => this.forum.list('latest').filter((topic) => topic.posts[0].author === this.name()).slice(0, 5));
  protected readonly badges = computed(() => BADGES.filter((badge) => this.person().badges.includes(badge.id)));
  protected readonly numbers = computed(() => [
    { label: 'Days here', value: this.person().joined },
    { label: 'Posts', value: this.written().length },
    { label: 'Likes received', value: this.written().reduce((sum, own) => sum + own.post.likes.length, 0) },
    { label: 'Answers', value: this.written().filter((own) => own.topic.solution === own.post.id).length },
  ]);
  protected readonly levelers = Object.fromEntries(this.forum.categories.map((own) => [own.id, (level: Level) => this.forum.followCategory(own.id, level)]));

  protected part(html: string, length = 220): string {
    return excerpt(html, [], length);
  }

  protected set(patch: Partial<{ mail: boolean; quotes: boolean }>): void {
    this.forum.settings.update((own) => ({ ...own, ...patch }));
  }
}
