import { Component, computed, inject, input } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { OxItemPicker, type PickerItem } from 'optimus-ext/item-picker';
import { OxNameColor } from 'optimus-ext/name-color';
import { type Awards, DAY, ageText, awardsOf, short } from './model';
import { AWARDS, ME, personOf } from './people';
import { type Bell, Feed } from './store';

const PLAIN = `
  button { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
  button:hover { color: var(--p-primary-color); }
  button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
`;

/** How long ago, with the whole date when you rest on it. */
@Component({
  selector: 'ox-community-feed-ago',
  template: `<time [attr.datetime]="iso()" [title]="whole()">{{ words() }}</time>`,
  styles: `:host { white-space: nowrap; }`,
})
export class Ago {
  readonly at = input.required<number>();
  protected readonly iso = computed(() => new Date(this.at()).toISOString());
  protected readonly whole = computed(() => new Date(this.at()).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' }));
  protected readonly words = computed(() => ageText(this.at()));
}

/** The round letter of a community, in its own colour. */
@Component({
  selector: 'ox-community-feed-mark',
  template: `{{ own()?.name?.charAt(0) }}`,
  host: { 'aria-hidden': 'true', '[style.--hue]': 'own()?.hue', '[style.--size]': 'size()' },
  styles: `
    :host { display: inline-grid; flex: none; place-items: center; width: var(--size); height: var(--size); border-radius: 50%; background: color-mix(in srgb, hsl(var(--hue) 65% 50%), var(--p-content-background) 78%); color: color-mix(in srgb, hsl(var(--hue) 65% 45%), var(--p-text-color) 55%); font-size: calc(var(--size) * 0.45); font-weight: 600; line-height: 1; }
  `,
})
export class Mark {
  private readonly feed = inject(Feed);
  readonly id = input.required<string>();
  readonly size = input('1.75rem');
  protected readonly own = computed(() => this.feed.community(this.id()));
}

/** Joins or leaves a community. */
@Component({
  selector: 'ox-community-feed-join',
  imports: [Button],
  template: `<p-button size="small" [severity]="on() ? 'secondary' : 'primary'" [outlined]="on()" [label]="on() ? 'Joined' : 'Join'" [ariaLabel]="(on() ? 'Leave ' : 'Join ') + feed.community(id())?.name" (onClick)="feed.join(id())" />`,
})
export class JoinButton {
  protected readonly feed = inject(Feed);
  readonly id = input.required<string>();
  protected readonly on = computed(() => this.id() in this.feed.joined());
}

const BELLS: readonly (PickerItem & { readonly id: Bell })[] = [
  { id: 'all', label: 'Everything', detail: 'You hear about every post', icon: 'pi pi-bell' },
  { id: 'best', label: 'The best', detail: 'You hear about posts many people like', icon: 'pi pi-star' },
  { id: 'off', label: 'Nothing', detail: 'You see them in your feed, that is all', icon: 'pi pi-bell-slash' },
];
/** What you want to hear about a community you joined. */
@Component({
  selector: 'ox-community-feed-bell',
  imports: [OxItemPicker],
  template: `<ox-item-picker iconOnly label="Notifications" [icon]="shown().icon ?? null" [searchable]="false" [items]="bells" [selected]="[shown().id]" (selectedChange)="set($event[0])" />`,
})
export class BellPicker {
  private readonly feed = inject(Feed);
  readonly id = input.required<string>();
  protected readonly bells = BELLS;
  protected readonly shown = computed(() => BELLS.find((own) => own.id === this.feed.joined()[this.id()]) ?? BELLS[2]);

  protected set(bell: string | undefined): void {
    if (bell) this.feed.joined.update((joined) => ({ ...joined, [this.id()]: bell as Bell }));
  }
}

/** The name of a community, with what it is about when you rest on it. */
@Component({
  selector: 'ox-community-feed-place',
  imports: [JoinButton, Mark, OxHoverCard],
  template: `
    <button type="button" [oxHoverCard]="card" (click)="$event.stopPropagation(); feed.go({ page: 'community', id: id() })">{{ own()?.name }}</button>
    <ng-template #card>
      <div class="card">
        <span class="head"><ox-community-feed-mark size="2.5rem" [id]="id()" /><span><strong>{{ own()?.name }}</strong><span class="muted">{{ feed.members(id()) }}</span></span></span>
        <span>{{ own()?.about }}</span>
        <ox-community-feed-join [id]="id()" />
      </div>
    </ng-template>
  `,
  styles: [PLAIN, `button { font-weight: 600; } .card { display: grid; gap: 0.75rem; width: 16rem; } .head { display: flex; align-items: center; gap: 0.75rem; } .head > span { display: grid; } .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }`],
})
export class PlaceName {
  protected readonly feed = inject(Feed);
  readonly id = input.required<string>();
  protected readonly own = computed(() => this.feed.community(this.id()));
}

/** Somebody's name, with who they are when you rest on it. */
@Component({
  selector: 'ox-community-feed-person',
  imports: [Avatar, Button, OxHoverCard, OxNameColor],
  template: `
    <button type="button" [oxHoverCard]="card" (click)="$event.stopPropagation(); feed.go({ page: 'user', name: name(), tab: 'overview' })">{{ name() }}</button>
    <ng-template #card>
      <div class="card">
        <span class="head"><p-avatar shape="circle" size="large" [label]="name().charAt(0).toUpperCase()" [oxNameColor]="name()" aria-hidden="true" /><span><strong>{{ name() }}</strong><span class="muted">{{ karma() }} karma, here since {{ since() }}</span></span></span>
        @if (person().about) { <span>{{ person().about }}</span> }
        @if (name() !== me) { <p-button size="small" [severity]="feed.following().has(name()) ? 'secondary' : 'primary'" [outlined]="feed.following().has(name())" [label]="feed.following().has(name()) ? 'Following' : 'Follow'" (onClick)="feed.follow(name())" /> }
      </div>
    </ng-template>
  `,
  styles: [PLAIN, `.card { display: grid; gap: 0.75rem; width: 16rem; } .head { display: flex; align-items: center; gap: 0.75rem; } .head > span { display: grid; min-width: 0; overflow-wrap: anywhere; } .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }`],
})
export class PersonName {
  protected readonly feed = inject(Feed);
  protected readonly me = ME;
  readonly name = input.required<string>();
  protected readonly person = computed(() => personOf(this.name()));
  protected readonly since = computed(() => new Date(Date.now() - this.person().joined * DAY).getFullYear());
  protected readonly karma = computed(() => {
    const { posts, comments } = this.feed.karmaOf(this.name(), this.person().karma);
    return short(posts + comments);
  });
}

/** The awards something got, with their names when you rest on them. */
@Component({
  selector: 'ox-community-feed-awards',
  template: `@for (own of shown(); track own.id) { <i [class]="own.icon" [style.color]="own.color" aria-hidden="true"></i> }<span>{{ count() }}</span>`,
  host: { role: 'img', '[attr.aria-label]': "'Awards: ' + words()", '[title]': 'words()' },
  styles: `:host { display: inline-flex; align-items: center; gap: 0.25rem; color: var(--p-text-muted-color); font-size: 0.875rem; } i { font-size: 0.875rem; } span { margin-inline-start: 0.125rem; }`,
})
export class AwardList {
  readonly awards = input.required<Awards>();
  protected readonly shown = computed(() => AWARDS.filter((own) => this.awards()[own.id]));
  protected readonly count = computed(() => awardsOf(this.awards()));
  protected readonly words = computed(() => this.shown().map((own) => `${this.awards()[own.id]} × ${own.name}`).join(', '));
}
