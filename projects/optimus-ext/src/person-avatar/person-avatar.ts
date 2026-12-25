import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Avatar } from '@openng/optimus-ui/avatar';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { readMapTexts } from 'optimus-ext/geo';
import { OxNameColor } from 'optimus-ext/name-color';
import { map } from 'rxjs';
import { personInitials } from './person-avatar-model';
import { PersonAvatarStyle } from './person-avatar-style';

/** One of the sizes of the theme, or any CSS length. */
export type PersonAvatarSize = 'small' | 'normal' | 'large' | 'xlarge' | (string & {});

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface PersonAvatarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  face?: Record<string, unknown>;
}

/** The text of an empty place, as a key of Optimus's `translation.aria`. */
export const PERSON_AVATAR_TRANSLATION_KEYS = { nobody: 'oxPersonAvatarNobody' } as const;

const PERSON_AVATAR_INSTANCE = new InjectionToken<OxPersonAvatar>('PERSON_AVATAR_INSTANCE');
const NAMED = ['small', 'normal', 'large', 'xlarge'];

/**
 * Somebody's picture: their photo, or their initials in a colour that always belongs to that name. A photo that
 * does not load makes way for the initials, and without a name it is an empty place that somebody can still take.
 * What you put inside, such as a dot for who is online, lies over it.
 *
 * ```html
 * <ox-person-avatar name="Ada Vermeer" [image]="ada.photo" />
 * ```
 */
@Component({
  selector: 'ox-person-avatar',
  imports: [Avatar, OxNameColor],
  template: `
    <p-avatar
      shape="circle"
      [class]="cx('face')"
      [pt]="{ root: ptm('face') }"
      [image]="photo() ?? undefined"
      [label]="photo() ? undefined : letters()"
      [icon]="nobody() ? 'pi pi-user' : undefined"
      [oxNameColor]="photo() ? null : name()"
      (onImageError)="broken.set(true)"
    />
    <ng-content />
  `,
  providers: [PersonAvatarStyle, { provide: PERSON_AVATAR_INSTANCE, useExisting: OxPersonAvatar }, { provide: PARENT_INSTANCE, useExisting: OxPersonAvatar }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    '[style.--ox-person-avatar-size]': 'named() ? null : size()',
    '[attr.role]': "decorative() ? null : 'img'",
    '[attr.aria-label]': 'decorative() ? null : spoken()',
    '[attr.title]': 'decorative() ? null : spoken()',
    '[attr.aria-hidden]': "decorative() ? 'true' : null",
  },
  hostDirectives: [Bind],
})
export class OxPersonAvatar extends BaseComponent<PersonAvatarPassThrough> {
  componentName = 'OxPersonAvatar';
  $pcOxPersonAvatar: OxPersonAvatar | undefined = inject(PERSON_AVATAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PersonAvatarStyle);

  /** Who it is; the initials and the colour come from it. Without one it is an empty place. */
  readonly name = input<string | null | undefined>(null);
  /** The address of a photo. */
  readonly image = input<string | null | undefined>(null);
  /** Other letters than the initials of the name. */
  readonly initials = input<string | null | undefined>(null);
  /** `small`, `normal`, `large`, `xlarge`, or any CSS length; also the CSS variable `--ox-person-avatar-size`. */
  readonly size = input<PersonAvatarSize>('normal');
  /** For beside the name: a screen reader skips it, and it has no name on hover. */
  readonly decorative = input(false, { transform: booleanAttribute });

  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  /** The photo did not load. Another photo gets a new try. */
  protected readonly broken = linkedSignal({ source: this.image, computation: () => false });
  protected readonly photo = computed(() => (this.broken() ? null : this.image() || null));
  protected readonly letters = computed(() => this.initials() ?? personInitials(this.name() ?? ''));
  /** Whether it is an empty place. */
  readonly nobody = computed(() => !this.name() && !this.photo() && !this.initials());
  protected readonly spoken = computed(() => this.name() || (this.nobody() ? this.texts().nobody : null));
  /** The size as the theme knows it, `null` for a length. */
  readonly named = computed(() => (NAMED.includes(this.size()) ? this.size() : null));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): { readonly nobody: string } {
    return readMapTexts(this.config.translation, PERSON_AVATAR_TRANSLATION_KEYS, { nobody: 'Nobody yet' }, ['nobody']);
  }
}
