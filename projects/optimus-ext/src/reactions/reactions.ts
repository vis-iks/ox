import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { map } from 'rxjs';
import { type Reaction, type ReactionEvent, hasReacted } from './reactions-model';
import { ReactionsStyle } from './reactions-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ReactionsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  chip?: Record<string, unknown>;
  count?: Record<string, unknown>;
}

/** Attributes for each element of the picker, through `pt`. */
export interface ReactionPickerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  button?: Record<string, unknown>;
  options?: Record<string, unknown>;
  option?: Record<string, unknown>;
}

/**
 * The texts they speak, as keys of Optimus's `translation.aria`: `label` (the row), `reaction`
 * (`{emoji}`, `{count}`) and `react` (the picker's button and panel).
 */
export const REACTIONS_TRANSLATION_KEYS = { label: 'oxReactionsLabel', reaction: 'oxReactionsReaction', react: 'oxReactionsReact' } as const;

type Texts = Readonly<Record<keyof typeof REACTIONS_TRANSLATION_KEYS, string>>;
const DEFAULT_TEXTS: Texts = { label: 'Reactions', reaction: '{emoji} {count}', react: 'React' };

/** The emoji the picker offers by default. */
export const DEFAULT_REACTIONS: readonly string[] = ['👍', '❤️', '😂', '😮', '🙏'];

const REACTIONS_INSTANCE = new InjectionToken<OxReactions>('REACTIONS_INSTANCE');
const REACTION_PICKER_INSTANCE = new InjectionToken<OxReactionPicker>('REACTION_PICKER_INSTANCE');

/** The texts from Optimus's `translation.aria`, English where a key is missing. */
function readTexts(aria: unknown): Texts {
  const own = (aria ?? {}) as Readonly<Record<string, string | undefined>>;
  const read = (key: keyof Texts): string => own[REACTIONS_TRANSLATION_KEYS[key]] ?? DEFAULT_TEXTS[key];
  return { label: read('label'), reaction: read('reaction'), react: read('react') };
}

/**
 * The reactions on a message, a post or a comment as a row of small chips. Pressing one gives it or
 * takes it back (`aria-pressed`). It is controlled: `onReact` reports, `withReaction` gives the new
 * list. Without reactions it takes no room. `ox-reaction-picker` adds one that is not there yet.
 *
 * ```html
 * <ox-reactions [reactions]="post.reactions" (onReact)="react($event)" />
 * ```
 */
@Component({
  selector: 'ox-reactions',
  imports: [Bind],
  template: `
    @for (reaction of reactions(); track reaction.emoji) {
      <button
        type="button"
        [class]="cx('chip', { mine: reaction.mine })"
        [pBind]="ptm('chip')"
        [attr.aria-pressed]="reaction.mine"
        [attr.aria-label]="spoken(reaction)"
        [attr.title]="reaction.people?.join(', ') || null"
        [disabled]="disabled()"
        (click)="onReact.emit({ emoji: reaction.emoji, on: !reaction.mine })"
      >
        <span>{{ reaction.emoji }}</span>
        @if (reaction.count > 1) {
          <span [class]="cx('count')" [pBind]="ptm('count')">{{ reaction.count }}</span>
        }
      </button>
    }
  `,
  providers: [ReactionsStyle, { provide: REACTIONS_INSTANCE, useExisting: OxReactions }, { provide: PARENT_INSTANCE, useExisting: OxReactions }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'group', '[attr.aria-label]': 'texts().label' },
  hostDirectives: [Bind],
})
export class OxReactions extends BaseComponent<ReactionsPassThrough> {
  componentName = 'OxReactions';
  $pcOxReactions: OxReactions | undefined = inject(REACTIONS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ReactionsStyle);

  /** The reactions, in the order they are shown. */
  readonly reactions = input<readonly Reaction[]>([]);
  /** Shows them without letting the viewer react. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** A reaction was pressed: `on` says whether the viewer gives it or takes it back. */
  readonly onReact = output<ReactionEvent>();

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => readTexts(this.config.translation?.aria))), { initialValue: readTexts(this.config.translation?.aria) });

  protected spoken({ emoji, count }: Reaction): string {
    return this.texts().reaction.replace('{emoji}', emoji).replace('{count}', String(count));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}

/**
 * A button that opens a few emoji to react with. The ones the viewer gave are marked, and picking
 * one again takes it back.
 *
 * ```html
 * <ox-reaction-picker [reactions]="post.reactions" (onReact)="react($event)" />
 * ```
 */
@Component({
  selector: 'ox-reaction-picker',
  imports: [Bind, ButtonModule, OxFocusBack, Popover],
  template: `
    <p-button type="button" size="small" severity="secondary" [rounded]="true" [text]="true" icon="pi pi-face-smile" [class]="cx('button')" [pt]="buttonPt()" [disabled]="disabled()" [ariaLabel]="texts().react" (onClick)="panel.toggle($event)" />
    <p-popover #panel [ariaLabel]="texts().react">
      <div [class]="cx('options')" [pBind]="ptm('options')">
        @for (emoji of options(); track emoji) {
          <button type="button" [class]="cx('option', { mine: given(emoji) })" [pBind]="ptm('option')" [attr.aria-pressed]="given(emoji)" (click)="onReact.emit({ emoji, on: !given(emoji) }); panel.hide()">{{ emoji }}</button>
        }
      </div>
    </p-popover>
  `,
  providers: [ReactionsStyle, { provide: REACTION_PICKER_INSTANCE, useExisting: OxReactionPicker }, { provide: PARENT_INSTANCE, useExisting: OxReactionPicker }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('picker')" },
  hostDirectives: [Bind],
})
export class OxReactionPicker extends BaseComponent<ReactionPickerPassThrough> {
  componentName = 'OxReactionPicker';
  $pcOxReactionPicker: OxReactionPicker | undefined = inject(REACTION_PICKER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ReactionsStyle);

  /** The emoji to choose from. */
  readonly options = input<readonly string[]>(DEFAULT_REACTIONS);
  /** The reactions there are, to mark the viewer's own. */
  readonly reactions = input<readonly Reaction[]>([]);
  /** Turns the button off. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** An emoji was picked: `on` says whether the viewer gives it or takes it back. */
  readonly onReact = output<ReactionEvent>();

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => readTexts(this.config.translation?.aria))), { initialValue: readTexts(this.config.translation?.aria) });

  protected given(emoji: string): boolean {
    return hasReacted(this.reactions(), emoji);
  }

  /** The button opens a panel. */
  protected buttonPt(): { root: Record<string, unknown> } {
    return { root: { ...this.ptm('button'), 'aria-haspopup': 'dialog' } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
