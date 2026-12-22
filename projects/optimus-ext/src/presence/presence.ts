import { Directive, InjectionToken, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AvatarGroup } from '@openng/optimus-ui/avatargroup';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { map } from 'rxjs';
import { PresenceStyle } from './presence-style';

/** Whoever has the page open. `active` says they are doing something now (typing, speaking). */
export interface OxPresencePerson {
  readonly id: string;
  readonly name: string;
  readonly active?: boolean;
}

/** The two texts it speaks, as keys of Optimus's `translation.aria`; `{count}` and `{names}` are filled in. */
export const PRESENCE_TRANSLATION_KEYS = { label: 'oxPresenceLabel', more: 'oxPresenceMore' } as const;

const DEFAULT_TEXTS = {
  label: 'People here: {count}',
  more: '{count} more: {names}',
};

const PRESENCE_INSTANCE = new InjectionToken<OxPresence>('PRESENCE_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Presence on an avatar group: who is here, each person once, the first `max` shown and the rest
 * folded into a `+3` that names them. `active` people get a ring (`activeClass`), so activity is a
 * shape and not only a colour. The group is named for a screen reader ("People here: 4").
 *
 * The group's content stays yours: loop over `presence.shown()` with your own avatars, and put the
 * `+N` in a `p-avatar` with `[class]="presence.moreClass"`, `[label]="presence.moreLabel()"` and
 * `[ariaLabel]="presence.moreSummary()"`.
 *
 * ```html
 * <p-avatar-group [oxPresence]="people" #presence="oxPresence">
 *   @for (person of presence.shown(); track person.id) {
 *     <span [class]="presence.itemClass(person)"><p-avatar [label]="initials(person)" shape="circle" /></span>
 *   }
 *   @if (presence.hidden().length) {
 *     <p-avatar [class]="presence.moreClass" [label]="presence.moreLabel()" [ariaLabel]="presence.moreSummary()" />
 *   }
 * </p-avatar-group>
 * ```
 *
 * An item's ring takes its colour from `--ox-presence-color` when the item sets it.
 */
@Directive({
  selector: 'p-avatar-group[oxPresence]',
  exportAs: 'oxPresence',
  providers: [PresenceStyle, { provide: PRESENCE_INSTANCE, useExisting: OxPresence }, { provide: PARENT_INSTANCE, useExisting: OxPresence }],
  host: { '[class]': "cx('root')", role: 'group', '[attr.aria-label]': 'label()' },
})
export class OxPresence<T extends OxPresencePerson = OxPresencePerson> extends BaseComponent {
  componentName = 'OxPresence';
  _componentStyle = inject(PresenceStyle);
  /** The Optimus avatar group this decorates; the directive needs nothing private from it. */
  readonly group = inject(AvatarGroup, { self: true });

  /** The people here; the same `id` twice (two tabs) is one person. */
  readonly oxPresence = input.required<readonly T[]>();
  /** How many avatars show before the rest fold into `+N`. */
  readonly oxPresenceMax = input(5);

  private readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  /** Each person once, the first entry of an `id` winning, in the order given. */
  readonly unique = computed(() => {
    const seen = new Set<string>();
    return this.oxPresence().filter((person) => (seen.has(person.id) ? false : (seen.add(person.id), true)));
  });
  readonly shown = computed(() => this.unique().slice(0, Math.max(0, this.oxPresenceMax())));
  readonly hidden = computed(() => this.unique().slice(Math.max(0, this.oxPresenceMax())));
  /** `+3`; empty when nobody is folded. */
  readonly moreLabel = computed(() => (this.hidden().length ? `+${this.hidden().length}` : ''));
  /** "3 more: Ada, Grace, Linus": the spoken and tooltip text of the `+N`. */
  readonly moreSummary = computed(() =>
    fill(this.aria().more, { count: this.hidden().length, names: this.hidden().map((person) => person.name).join(', ') }),
  );
  readonly label = computed(() => fill(this.aria().label, { count: this.unique().length }));

  readonly moreClass = this.cx('more') ?? '';

  /** The class of one person's wrapper: the ring when they are active. */
  itemClass(person: OxPresencePerson): string {
    const item = this.cx('item') ?? '';
    return person.active ? `${item} ${this.cx('active') ?? ''}` : item;
  }

  private ariaTexts(): { label: string; more: string } {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      label: aria[PRESENCE_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label,
      more: aria[PRESENCE_TRANSLATION_KEYS.more] ?? DEFAULT_TEXTS.more,
    };
  }
}
