import { Component, computed, inject, input } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { OxItemPicker, type PickerItem } from 'optimus-ext/item-picker';
import { OxNameColor } from 'optimus-ext/name-color';
import { Drafts } from './drafts';
import { type Level, type NoticeKind, shortAge, spoken } from './model';
import { ME, personOf } from './people';
import { Forum } from './store';

export const LEVELS: readonly (PickerItem & { readonly id: Level })[] = [
  { id: 'watching', label: 'Watching', detail: 'You hear about every reply', icon: 'pi pi-eye' },
  { id: 'tracking', label: 'Tracking', detail: 'You see how many replies are new', icon: 'pi pi-bell' },
  { id: 'normal', label: 'Normal', detail: 'You hear about it when somebody names you', icon: 'pi pi-minus' },
  { id: 'muted', label: 'Muted', detail: 'You hear nothing, and it leaves your lists', icon: 'pi pi-bell-slash' },
];
export const NOTICES: Readonly<Record<NoticeKind, { readonly icon: string; readonly text: string; readonly label: string }>> = {
  mention: { icon: 'pi pi-at', text: 'named you', label: 'Mention' },
  reply: { icon: 'pi pi-reply', text: 'answered you', label: 'Reply' },
  quote: { icon: 'pi pi-comment', text: 'quoted you', label: 'Quote' },
  like: { icon: 'pi pi-heart', text: 'liked your post', label: 'Like' },
  message: { icon: 'pi pi-envelope', text: 'sent you a message', label: 'Message' },
  solution: { icon: 'pi pi-check-circle', text: 'marked your answer as the solution', label: 'Answer' },
  badge: { icon: 'pi pi-trophy', text: 'is your new badge', label: 'Badge' },
  reminder: { icon: 'pi pi-clock', text: 'asks for your attention', label: 'Reminder' },
};

/** How long ago, with the whole date when you rest on it. */
@Component({
  selector: 'ox-forum-ago',
  template: `<time [attr.datetime]="iso()" [title]="whole()">{{ whole() && short() }}</time>`,
  styles: `:host { white-space: nowrap; }`,
})
export class Ago {
  readonly at = input.required<number>();
  protected readonly iso = computed(() => new Date(this.at()).toISOString());
  protected readonly whole = computed(() => new Date(this.at()).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' }));
  protected readonly short = computed(() => shortAge(this.at()));
}

/** What you see of somebody when you rest on their name. */
@Component({
  selector: 'ox-forum-person-card',
  imports: [Ago, Avatar, Button, OxNameColor],
  template: `
    @let who = person();
    <div class="head">
      <p-avatar shape="circle" size="large" [label]="who.name.charAt(0)" [oxNameColor]="who.name" aria-hidden="true" />
      <div><strong>{{ who.name }}</strong><span class="muted">&#64;{{ who.handle }}@if (who.title) {, {{ who.title }}}</span></div>
    </div>
    <p>{{ who.about }}</p>
    <dl>
      <div><dt>Posts</dt><dd>{{ stats().posts }}</dd></div>
      <div><dt>Likes</dt><dd>{{ stats().likes }}</dd></div>
      <div><dt>Joined</dt><dd><ox-forum-ago [at]="since()" /></dd></div>
    </dl>
    <div class="acts">
      <p-button size="small" severity="secondary" label="Profile" (onClick)="forum.go({ page: 'user', name: who.name, tab: 'summary' })" />
      @if (who.name !== me) {
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-envelope" label="Message" (onClick)="drafts.newMessage([who.name])" />
      }
    </div>
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; width: 17rem; max-width: 100%; }
    .head { display: flex; align-items: center; gap: 0.75rem; }
    .head > div { display: grid; min-width: 0; overflow-wrap: anywhere; }
    .muted, dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    p, dl, dd { margin: 0; }
    dl { display: flex; gap: 1.5rem; }
    .acts { display: flex; gap: 0.5rem; }
  `,
})
export class PersonCard {
  protected readonly forum = inject(Forum);
  protected readonly drafts = inject(Drafts);
  protected readonly me = ME;
  readonly name = input.required<string>();
  protected readonly person = computed(() => personOf(this.name()));
  protected readonly since = computed(() => Date.now() - this.person().joined * 86_400_000);
  protected readonly stats = computed(() => {
    const posts = this.forum.open().flatMap(spoken).filter((post) => post.author === this.name());
    return { posts: posts.length, likes: posts.reduce((sum, post) => sum + post.likes.length, 0) };
  });
}

/** Somebody's picture, with their card on hover. */
@Component({
  selector: 'ox-forum-face',
  imports: [Avatar, OxHoverCard, OxNameColor, PersonCard],
  template: `
    <button type="button" [oxHoverCard]="card" [attr.aria-label]="name()" (click)="$event.stopPropagation(); forum.go({ page: 'user', name: name(), tab: 'summary' })">
      <p-avatar shape="circle" [size]="size()" [label]="name().charAt(0)" [oxNameColor]="name()" aria-hidden="true" />
    </button>
    <ng-template #card><ox-forum-person-card [name]="name()" /></ng-template>
  `,
  styles: `
    :host { display: inline-flex; }
    button { display: inline-flex; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer; }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
  `,
})
export class Face {
  protected readonly forum = inject(Forum);
  readonly name = input.required<string>();
  readonly size = input<'normal' | 'large' | 'xlarge'>('normal');
}

/** Somebody's name, to their page and with their card on hover. */
@Component({
  selector: 'ox-forum-name',
  imports: [OxHoverCard, PersonCard],
  template: `
    <button type="button" [oxHoverCard]="card" (click)="forum.go({ page: 'user', name: name(), tab: 'summary' })">{{ name() }}</button>
    <ng-template #card><ox-forum-person-card [name]="name()" /></ng-template>
  `,
  styles: `
    :host { min-width: 0; }
    button { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
    button:hover { color: var(--p-primary-color); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
  `,
})
export class Name {
  protected readonly forum = inject(Forum);
  readonly name = input.required<string>();
}

/** The category and tags of a topic, each to its own list. */
@Component({
  selector: 'ox-forum-labels',
  template: `
    @if (forum.category(category()); as own) {
      <button type="button" (click)="forum.go({ page: 'list', view: 'latest', category: own.id })"><span class="dot" [style.background]="own.color"></span>{{ own.name }}</button>
    } @else {
      <span class="private"><i class="pi pi-envelope" aria-hidden="true"></i> {{ withWhom() }}</span>
    }
    @for (tag of tags(); track tag) {
      <button type="button" class="tag" (click)="forum.go({ page: 'list', view: 'latest', tag })">#{{ tag }}</button>
    }
  `,
  styles: `
    :host { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.125rem 0.625rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    button, .private { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; cursor: pointer; }
    button:hover { color: var(--p-text-color); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .private { cursor: default; }
    .dot { width: 0.625rem; height: 0.625rem; border-radius: 2px; }
  `,
})
export class Labels {
  protected readonly forum = inject(Forum);
  readonly category = input.required<string | null>();
  readonly tags = input<readonly string[]>([]);
  /** Who can read it, when it is a private message. */
  readonly people = input<readonly string[]>([]);
  protected readonly withWhom = computed(() => {
    const others = this.people().filter((name) => name !== ME);
    return others.length ? `With ${others.join(' and ')}` : 'Private message';
  });
}

/** How closely to follow something. */
@Component({
  selector: 'ox-forum-level',
  imports: [OxItemPicker],
  template: `<ox-item-picker [label]="shown().label" [icon]="shown().icon ?? null" [searchable]="false" [items]="levels" [selected]="[level()]" (selectedChange)="change()($any($event[0] ?? level()))" />`,
  styles: `:host { display: inline-flex; }`,
})
export class LevelPicker {
  protected readonly levels = LEVELS;
  readonly level = input.required<Level>();
  /** What to do with the picked level. */
  readonly change = input.required<(level: Level) => void>();
  protected readonly shown = computed(() => LEVELS.find((own) => own.id === this.level()) ?? LEVELS[2]);
}
