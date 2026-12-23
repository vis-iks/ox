import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, inject, input } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { MessageBubbleStyle } from './message-bubble-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MessageBubblePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  avatar?: Record<string, unknown>;
  body?: Record<string, unknown>;
  line?: Record<string, unknown>;
  box?: Record<string, unknown>;
  author?: Record<string, unknown>;
  content?: Record<string, unknown>;
  text?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  footer?: Record<string, unknown>;
}

const MESSAGE_BUBBLE_INSTANCE = new InjectionToken<OxMessageBubble>('MESSAGE_BUBBLE_INSTANCE');

/**
 * One message: a bubble on the left, or on the right for the viewer's own (`mine`). In a run by one
 * author, `first` and `last` join the corners. What you put inside stands above the text: a quote, a
 * picture, a file, or your own text when it is Markdown. Three attributes place the rest:
 * `oxBubbleAvatar` beside the bubble (hidden inside a run, where it keeps its room),
 * `oxBubbleActions` next to it on hover and keyboard focus, and `oxBubbleFooter` under it.
 *
 * ```html
 * <ox-message-bubble [text]="message.text" author="Ada" meta="10:05">
 *   <p-avatar oxBubbleAvatar label="A" shape="circle" />
 * </ox-message-bubble>
 * ```
 */
@Component({
  selector: 'ox-message-bubble',
  imports: [Bind],
  template: `
    <span [class]="cx('avatar')" [pBind]="ptm('avatar')"><ng-content select="[oxBubbleAvatar]" /></span>
    <div [class]="cx('body')" [pBind]="ptm('body')">
      <div [class]="cx('line')" [pBind]="ptm('line')">
        <div [class]="cx('box')" [pBind]="ptm('box')">
          @if (author() && first() && !mine()) {
            <span [class]="cx('author')" [pBind]="ptm('author')">{{ author() }}</span>
          }
          <ng-content />
          @if (text() || meta()) {
            <div [class]="cx('content')" [pBind]="ptm('content')">
              @if (text()) {
                <span [class]="cx('text')" [pBind]="ptm('text')">{{ text() }}</span>
              }
              @if (meta()) {
                <span [class]="cx('meta')" [pBind]="ptm('meta')">{{ meta() }}</span>
              }
            </div>
          }
        </div>
        <div [class]="cx('actions')" [pBind]="ptm('actions')"><ng-content select="[oxBubbleActions]" /></div>
      </div>
      <div [class]="cx('footer')" [pBind]="ptm('footer')"><ng-content select="[oxBubbleFooter]" /></div>
    </div>
  `,
  providers: [MessageBubbleStyle, { provide: MESSAGE_BUBBLE_INSTANCE, useExisting: OxMessageBubble }, { provide: PARENT_INSTANCE, useExisting: OxMessageBubble }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMessageBubble extends BaseComponent<MessageBubblePassThrough> {
  componentName = 'OxMessageBubble';
  $pcOxMessageBubble: OxMessageBubble | undefined = inject(MESSAGE_BUBBLE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MessageBubbleStyle);

  /** The text, line breaks kept. Leave it out and put your own text inside to draw Markdown or mentions. */
  readonly text = input('');
  /** The viewer's own message: on the right, in their colour. */
  readonly mine = input(false, { transform: booleanAttribute });
  /** The first of a run by one author: it shows the author and the avatar. */
  readonly first = input(true, { transform: booleanAttribute });
  /** The last of a run by one author. */
  readonly last = input(true, { transform: booleanAttribute });
  /** The name above the first bubble of a run by someone else; leave it out for a conversation of two. */
  readonly author = input('');
  /** The small text at the end: the time, or "edited 10:20" (already formatted and translated). */
  readonly meta = input('');
  /** `outlined` has no ground and muted text: a removed message, or one that is still being sent. */
  readonly variant = input<'filled' | 'outlined'>('filled');

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
