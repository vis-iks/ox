import { Component, Directive, booleanAttribute, computed, inject, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { OxPersonAvatar, type PersonAvatarSize } from 'optimus-ext/person-avatar';
import { Leaves } from './leaves';
import type { Place } from './model';
import { Office } from './office';
import { pictureOf } from './portrait';
import { Staff } from './staff';
import { dayWord, shortDay, today } from './words';

/** The address of a place: with a router this is your `routerLink`. */
export const hrefOf = ({ page, person, tab, candidate }: Place): string => `#/${[page, person ?? candidate, tab].filter(Boolean).join('/')}`;

/** A link to another place in the app. */
@Directive({ selector: 'a[oxPlace]', host: { '[attr.href]': 'href()', '(click)': 'go($event)' } })
export class PlaceLink {
  private readonly office = inject(Office);
  readonly oxPlace = input.required<Place>();
  protected readonly href = computed(() => hrefOf(this.oxPlace()));

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.office.place.set(this.oxPlace());
  }
}

/** Somebody's picture: a photo, a drawn face, or the first letters of the name. */
@Component({
  selector: 'ox-hrm-face',
  imports: [OxPersonAvatar],
  template: `<ox-person-avatar decorative [name]="name() || own().name" [image]="picture()" [size]="size()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Face {
  private readonly staff = inject(Staff);
  readonly id = input<string | null>(null);
  /** For somebody who does not work here. */
  readonly name = input('');
  readonly size = input<PersonAvatarSize>('normal');
  protected readonly own = computed(() => this.staff.person(this.id()));
  protected readonly picture = computed(() => (this.id() ? pictureOf(this.own().picture) : null));
}

/** Where somebody is today: at a site, at home, at a customer, or away. */
@Component({
  selector: 'ox-hrm-today',
  template: `@if (now(); as own) { <i [class]="own.icon" aria-hidden="true"></i><span>{{ own.text }}</span> }`,
  styles: `:host { display: inline-flex; align-items: center; gap: 0.375rem; min-width: 0; } i { font-size: 0.875em; } span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
})
export class Today {
  private readonly leaves = inject(Leaves);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly id = input.required<string>();
  protected readonly now = computed(() => {
    const own = this.staff.person(this.id());
    if (own.left && own.left < today()) return { icon: 'pi pi-sign-out', text: `Left ${dayWord(own.left)}` };
    if (own.started > today()) return { icon: 'pi pi-sign-in', text: `Begins ${dayWord(own.started)}` };
    const free = this.office.free().get(today());
    if (free) return { icon: 'pi pi-calendar', text: `Free, ${free}` };
    const leave = this.leaves.now(own.id);
    if (leave && !leave.half) {
      const kind = this.leaves.kindFor(leave);
      return { icon: kind.icon, text: leave.to > today() ? `${kind.name} until ${shortDay(leave.to)}` : `${kind.name} today` };
    }
    const where = this.office.where(this.staff.whereOn(own, today()));
    return where ? { icon: where.icon, text: where.name } : { icon: 'pi pi-moon', text: 'Does not work today' };
  });
}

/** Somebody's name with their picture. Rest on it for a card with how to reach them; press it for everything. */
@Component({
  selector: 'ox-hrm-person',
  imports: [Face, OxHoverCard, PlaceLink, Today],
  template: `
    @if (id()) {
      <a class="who" [oxPlace]="{ page: 'people', person: id()! }" [oxHoverCard]="card">
        @if (!bare()) { <ox-hrm-face [size]="small() ? 'small' : 'normal'" [id]="id()" /> }
        @if (!mute()) { <span class="text"><span class="name">{{ own().name }}</span>@if (detail() !== null) { <span class="detail">{{ detail() || own().role }}</span> }</span> } @else { <span class="hidden">{{ own().name }}</span> }
      </a>
      <ng-template #card>
        <div class="card">
          <ox-hrm-face size="large" [id]="id()" />
          <div><strong>{{ own().name }}</strong><span class="detail">{{ own().role }}, {{ office.team(own().team).name }}</span></div>
          <div class="facts"><ox-hrm-today [id]="id()!" /><a [href]="'mailto:' + own().email"><i class="pi pi-envelope" aria-hidden="true"></i>{{ own().email }}</a>@if (own().phone) { <a [href]="'tel:' + own().phone.split(' ').join('')"><i class="pi pi-phone" aria-hidden="true"></i>{{ own().phone }}</a> }</div>
        </div>
      </ng-template>
    } @else { <span class="detail">Nobody</span> }
  `,
  styles: `
    :host { display: inline-flex; min-width: 0; max-width: 100%; vertical-align: middle; }
    .who { display: inline-flex; align-items: center; gap: 0.625rem; min-width: 0; border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
    .text { display: grid; min-width: 0; }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
    .who:hover .name { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
    .detail { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 400; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    /* Without a picture it is a word in a sentence. */
    :host(.bare), :host(.bare) :is(.who, .text, .name) { display: inline; vertical-align: baseline; white-space: normal; }
    .card { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 0.75rem; min-width: 14rem; }
    .facts { grid-column: 1 / -1; display: grid; gap: 0.375rem; font-size: 0.875rem; }
    .facts a { display: inline-flex; align-items: center; gap: 0.5rem; color: inherit; text-decoration: none; }
    .facts a:hover { color: var(--p-primary-color); }
    .facts i { color: var(--p-text-muted-color); }
  `,
  host: { '[class.bare]': 'bare()' },
})
export class PersonLink {
  protected readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly id = input.required<string | null>();
  readonly small = input(false, { transform: booleanAttribute });
  /** Without the picture. */
  readonly bare = input(false, { transform: booleanAttribute });
  /** Only the picture; the name is for a screen reader. */
  readonly mute = input(false, { transform: booleanAttribute });
  /** A line under the name: `''` is the job, `null` is none. */
  readonly detail = input<string | null>(null);
  protected readonly own = computed(() => this.staff.person(this.id()));
}

/** A few of them together. */
@Component({
  selector: 'ox-hrm-faces',
  imports: [OxAvatarStack],
  template: `<ox-avatar-stack size="small" [people]="people()" [max]="most()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Faces {
  private readonly staff = inject(Staff);
  readonly ids = input.required<readonly string[]>();
  readonly most = input(5);
  protected readonly people = computed(() => this.ids().map((id) => ({ name: this.staff.person(id).name, image: pictureOf(this.staff.person(id).picture) })));
}

/** A state in a word and a colour. */
@Component({ selector: 'ox-hrm-state', imports: [Tag], template: `<p-tag [severity]="$any(state().severity)" [value]="state().name" />`, styles: `:host { display: inline-flex; flex: none; } p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; white-space: nowrap; }` })
export class StateTag {
  readonly state = input.required<{ readonly name: string; readonly severity: string }>();
}
