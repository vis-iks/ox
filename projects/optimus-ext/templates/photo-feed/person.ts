import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { OxNameColor } from 'optimus-ext/name-color';
import { PhotoStore } from './store';
import { short } from './types';

/** Follow, following, asked: one button that says which, and changes it. */
@Component({
  selector: 'ox-photo-follow',
  imports: [Button],
  template: `
    @let relation = store.relation(who());
    @if (who() !== store.me) {
      <p-button size="small" [severity]="relation === 'Following' || relation === 'Asked' ? 'secondary' : 'primary'" [text]="text() && relation !== 'Following'" [label]="relation" [ariaLabel]="relation + ', ' + store.person(who()).name" (onClick)="store.follow(who())" />
    }
  `,
})
export class PhotoFollow {
  protected readonly store = inject(PhotoStore);
  readonly who = input.required<string>();
  /** Without a ground, for in a line of text. */
  readonly text = input(false, { transform: booleanAttribute });
}

/** The avatar, with a ring while there is a story: pressing it plays the story, or goes to the profile. */
@Component({
  selector: 'ox-photo-avatar',
  imports: [Avatar, OxNameColor],
  template: `
    @let person = store.person(who());
    <button type="button" [class.ring]="!!story()" [class.seen]="story() && store.isSeen(story()!)" [attr.aria-label]="story() ? 'Story of ' + person.name : person.name" (click)="story() ? store.play(who()) : store.visit(who())">
      <p-avatar shape="circle" [size]="size()" [label]="person.name.charAt(0)" [oxNameColor]="person.name" aria-hidden="true" />
    </button>
  `,
  styles: `
    :host { display: inline-flex; flex: none; }
    button { display: inline-flex; padding: 0; border: 0; border-radius: 50%; background: none; font: inherit; cursor: pointer; }
    .ring { margin: 4px; outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .seen { outline-color: var(--p-content-border-color); }
    button:focus-visible { outline: 2px solid var(--p-text-color); outline-offset: 2px; }
  `,
})
export class PhotoAvatar {
  protected readonly store = inject(PhotoStore);
  readonly who = input.required<string>();
  readonly size = input<'normal' | 'large' | 'xlarge'>('normal');
  protected readonly story = computed(() => (this.who() === this.store.me || this.store.following().includes(this.who()) ? this.store.storyOf(this.who()) : undefined));
}

/** A name to press, with a small card about the person when you stay on it. */
@Component({
  selector: 'ox-photo-name',
  imports: [OxHoverCard, PhotoFollow],
  template: `
    @let person = store.person(who());
    <button type="button" [oxHoverCard]="card" (click)="store.visit(who())">{{ person.name }}</button>
    @if (person.verified) {<i class="pi pi-verified" role="img" aria-label="Verified"></i>}
    <ng-template #card>
      <div class="card">
        <strong>{{ person.name }}</strong><span class="muted">{{ person.handle }}</span>
        <span>{{ person.about }}</span>
        <span class="muted">{{ short(person.followers) }} followers</span>
        @if (store.canSee(person.id)) {
          <span class="three">@for (post of last(); track post.id) {<img [src]="post.pictures[0].src" alt="" />}</span>
        }
        <ox-photo-follow [who]="who()" />
      </div>
    </ng-template>
  `,
  styles: `
    :host { white-space: nowrap; }
    button { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; cursor: pointer; }
    button:hover { text-decoration: underline; }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    i { margin-inline-start: 0.25rem; color: var(--p-primary-color); font-size: 0.875rem; }
    .card { display: grid; justify-items: start; gap: 0.25rem; width: 16rem; white-space: normal; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.25rem; margin: 0.5rem 0; }
    .three img { display: block; width: 100%; aspect-ratio: 1; border-radius: var(--p-border-radius-sm); object-fit: cover; }
  `,
})
export class PhotoName {
  protected readonly store = inject(PhotoStore);
  readonly who = input.required<string>();
  protected readonly short = short;
  protected readonly last = computed(() => this.store.visible().filter((post) => post.by === this.who()).slice(0, 3));
}

/** Somebody in a list: the avatar, the name, a quiet line, and what you put at the end. */
@Component({
  selector: 'ox-photo-person',
  imports: [PhotoAvatar, PhotoName],
  template: `<ox-photo-avatar [who]="who()" /><span class="text"><ox-photo-name [who]="who()" /><span class="muted">{{ detail() ?? store.person(who()).handle }}</span></span><ng-content />`,
  styles: `
    :host { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
    .text { display: grid; flex: 1; min-width: 0; line-height: 1.35; }
    .muted { overflow: hidden; color: var(--p-text-muted-color); font-size: 0.875rem; text-overflow: ellipsis; white-space: nowrap; }
  `,
})
export class PhotoPerson {
  protected readonly store = inject(PhotoStore);
  readonly who = input.required<string>();
  readonly detail = input<string>();
}
