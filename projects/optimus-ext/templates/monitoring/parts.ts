import { booleanAttribute, Component, Directive, computed, inject, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { OxPersonAvatar, type PersonAvatarSize } from 'optimus-ext/person-avatar';
import { SEVERITIES } from './colours';
import { Desk } from './desk';
import type { AlertState, Labels, Place, Severity } from './model';
import { STATES } from './watch';

/** The address of a place: with a router this is your `routerLink`. */
export const hrefOf = ({ page, board, panel, view, tab, rule }: Place): string => `#/${[page, board, panel, view, tab, rule].filter(Boolean).join('/')}`;

/** A link to another place in the app. */
@Directive({ selector: 'a[oxPlace]', host: { '[attr.href]': 'href()', '(click)': 'go($event)' } })
export class PlaceLink {
  private readonly desk = inject(Desk);
  readonly oxPlace = input.required<Place>();
  protected readonly href = computed(() => hrefOf(this.oxPlace()));

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.desk.go(this.oxPlace());
  }
}

/** Somebody of the team. */
@Component({
  selector: 'ox-monitoring-face',
  imports: [OxPersonAvatar],
  template: `<ox-person-avatar [decorative]="!alone()" [name]="name()" [size]="size()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Face {
  private readonly desk = inject(Desk);
  readonly id = input.required<string>();
  readonly size = input<PersonAvatarSize>('1.75rem');
  /** Without the name beside it: a screen reader says it, and it shows on hover. */
  readonly alone = input(false, { transform: booleanAttribute });
  protected readonly name = computed(() => this.desk.member(this.id()).name);
}

/** How an alert is: going off, about to, fine. */
@Component({
  selector: 'ox-monitoring-state',
  imports: [Tag],
  template: `<p-tag [severity]="look().severity" [icon]="look().icon" [value]="quiet() ? 'Quiet' : look().name" />`,
  styles: `:host { display: inline-flex; flex: none; } p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; white-space: nowrap; }`,
})
export class StateTag {
  readonly state = input.required<AlertState>();
  /** Somebody asked for silence. */
  readonly quiet = input(false);
  protected readonly look = computed(() => (this.quiet() ? { name: 'Quiet', icon: 'pi pi-bell-slash', severity: 'secondary' as const } : STATES[this.state()]));
}

/** How bad it is, as an icon in its colour with the word for whoever cannot see it. */
@Component({
  selector: 'ox-monitoring-severity',
  template: `<i [class]="look().icon" [class.named]="named()" aria-hidden="true"></i><span [class.hidden]="!named()">{{ look().name }}</span>`,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 0.375rem; flex: none; white-space: nowrap; }
    :host(.bad) i { color: light-dark(var(--p-red-600), var(--p-red-400)); }
    :host(.warn) i { color: light-dark(var(--p-amber-600), var(--p-amber-400)); }
    :host(.info) i { color: light-dark(var(--p-blue-600), var(--p-blue-400)); }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
  host: { '[class]': 'look().tone', '[attr.title]': 'look().name' },
})
export class SeverityMark {
  readonly severity = input.required<Severity>();
  readonly named = input(false);
  protected readonly look = computed(() => SEVERITIES[this.severity()]);
}

/** Labels as small pairs of a name and a value. */
@Component({
  selector: 'ox-monitoring-labels',
  template: `@for (own of all(); track own[0]) { <span><b>{{ own[0] }}</b>{{ own[1] }}</span> }`,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 0.25rem; min-width: 0; }
    span { display: inline-flex; gap: 0.375rem; min-width: 0; padding: 0 0.375rem; border-radius: var(--p-border-radius-sm); background: var(--p-content-hover-background); color: var(--p-text-color); font-size: 0.8125rem; line-height: 1.5rem; overflow-wrap: anywhere; }
    b { color: var(--p-text-muted-color); font-weight: 400; }
  `,
})
export class LabelList {
  readonly labels = input.required<Labels>();
  /** Those that are said elsewhere. */
  readonly without = input<readonly string[]>([]);
  protected readonly all = computed(() => Object.entries(this.labels()).filter(([name]) => !this.without().includes(name)));
}
