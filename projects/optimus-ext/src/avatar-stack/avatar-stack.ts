import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { OxPersonAvatar, type PersonAvatarSize } from 'optimus-ext/person-avatar';
import { AvatarStackStyle } from './avatar-stack-style';

/** Somebody in the stack. */
export interface AvatarStackPerson {
  readonly name: string;
  /** The address of a photo; without one the initials show. */
  readonly image?: string | null;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface AvatarStackPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  person?: Record<string, unknown>;
  more?: Record<string, unknown>;
}

const AVATAR_STACK_INSTANCE = new InjectionToken<OxAvatarStack>('AVATAR_STACK_INSTANCE');

/**
 * Who is in something, in little room: the first few people as overlapping avatars, and `+3` for the others.
 * A name shows on hover, also the names behind the `+3`, and a screen reader hears them as one list.
 *
 * ```html
 * <ox-avatar-stack [people]="team" [max]="3" />
 * ```
 */
@Component({
  selector: 'ox-avatar-stack',
  imports: [Bind, OxPersonAvatar],
  template: `
    @for (person of shown(); track $index) {
      <ox-person-avatar [class]="cx('person')" [pBind]="ptm('person')" [name]="person.name" [image]="person.image" [size]="size()" />
    }
    @if (rest().length) {
      <ox-person-avatar [class]="cx('more')" [pBind]="ptm('more')" [name]="namesOf(rest())" [initials]="'+' + rest().length" [size]="size()" />
    }
  `,
  providers: [AvatarStackStyle, { provide: AVATAR_STACK_INSTANCE, useExisting: OxAvatarStack }, { provide: PARENT_INSTANCE, useExisting: OxAvatarStack }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    '[attr.role]': "decorative() || !people().length ? null : 'img'",
    '[attr.aria-label]': 'decorative() || !people().length ? null : namesOf(people())',
    '[attr.aria-hidden]': "decorative() ? 'true' : null",
  },
  hostDirectives: [Bind],
})
export class OxAvatarStack extends BaseComponent<AvatarStackPassThrough> {
  componentName = 'OxAvatarStack';
  $pcOxAvatarStack: OxAvatarStack | undefined = inject(AVATAR_STACK_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AvatarStackStyle);

  /** The people, the most important first. */
  readonly people = input.required<readonly AvatarStackPerson[]>();
  /** How many avatars show; the others are counted. */
  readonly max = input(5);
  /** The size of the avatars: `small`, `normal`, `large`, `xlarge`, or any CSS length. */
  readonly size = input<PersonAvatarSize>('normal');
  /** For beside text that already names them: a screen reader skips it. */
  readonly decorative = input(false, { transform: booleanAttribute });

  protected readonly shown = computed(() => this.people().slice(0, this.max()));
  protected readonly rest = computed(() => this.people().slice(this.max()));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
  protected namesOf(people: readonly AvatarStackPerson[]): string {
    return people.map(({ name }) => name).join(', ');
  }
}
