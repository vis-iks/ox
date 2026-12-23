import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { messageBubbleTokens } from './message-bubble-tokens';

/** The CSS of `ox-message-bubble`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  /* The quarter that stays free holds the actions, beside the bubble. */
  .ox-message-bubble { display: flex; align-items: flex-start; gap: 0.5rem; box-sizing: border-box; width: fit-content; min-width: 0; max-width: min(42rem, 75%); }
  .ox-message-bubble-mine { margin-inline-start: auto; }
  .ox-message-bubble-avatar { display: flex; flex: none; justify-content: center; width: dt('oxmessagebubble.avatar.size'); }
  .ox-message-bubble-avatar:empty { display: none; }
  /* Inside a run the column stays, so the bubbles line up. */
  .ox-message-bubble:not(.ox-message-bubble-first) .ox-message-bubble-avatar { height: 0; visibility: hidden; }
  .ox-message-bubble-body { display: flex; flex-direction: column; min-width: 0; }
  .ox-message-bubble-mine .ox-message-bubble-body { align-items: flex-end; }
  .ox-message-bubble-line { position: relative; display: flex; min-width: 0; max-width: 100%; }
  .ox-message-bubble-box { display: flex; flex-direction: column; gap: 0.25rem; box-sizing: border-box; min-width: 0; padding: dt('oxmessagebubble.padding'); border: 1px solid transparent; border-radius: dt('oxmessagebubble.border.radius'); background: dt('oxmessagebubble.background'); color: dt('oxmessagebubble.color'); font-size: dt('oxmessagebubble.font.size'); }
  .ox-message-bubble-mine .ox-message-bubble-box { background: dt('oxmessagebubble.mine.background'); }
  .ox-message-bubble:not(.ox-message-bubble-mine):not(.ox-message-bubble-first) .ox-message-bubble-box { border-start-start-radius: dt('oxmessagebubble.joined.radius'); }
  .ox-message-bubble:not(.ox-message-bubble-mine):not(.ox-message-bubble-last) .ox-message-bubble-box { border-end-start-radius: dt('oxmessagebubble.joined.radius'); }
  .ox-message-bubble-mine:not(.ox-message-bubble-first) .ox-message-bubble-box { border-start-end-radius: dt('oxmessagebubble.joined.radius'); }
  .ox-message-bubble-mine:not(.ox-message-bubble-last) .ox-message-bubble-box { border-end-end-radius: dt('oxmessagebubble.joined.radius'); }
  .ox-message-bubble-outlined .ox-message-bubble-box { border-color: dt('oxmessagebubble.outlined.border.color'); background: transparent; color: dt('oxmessagebubble.outlined.color'); }
  .ox-message-bubble-author { overflow: hidden; font-size: dt('oxmessagebubble.author.font.size'); font-weight: dt('oxmessagebubble.author.font.weight'); text-overflow: ellipsis; white-space: nowrap; }
  /* The time stands behind the last words where it fits, and goes to a line of its own where it does not. */
  .ox-message-bubble-content { display: flex; flex-wrap: wrap; align-items: flex-end; column-gap: 0.75rem; min-width: 0; }
  .ox-message-bubble-text { min-width: 0; overflow-wrap: anywhere; white-space: pre-wrap; }
  .ox-message-bubble-meta { align-self: flex-end; margin-inline-start: auto; color: dt('oxmessagebubble.meta.color'); font-size: dt('oxmessagebubble.meta.font.size'); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ox-message-bubble-actions { position: absolute; top: 50%; inset-inline-start: 100%; z-index: 1; display: flex; padding: 0 0.25rem; transform: translateY(-50%); opacity: 0; pointer-events: none; transition: opacity dt('oxmessagebubble.transition.duration'); }
  .ox-message-bubble-mine .ox-message-bubble-actions { inset-inline-start: auto; inset-inline-end: 100%; }
  .ox-message-bubble:hover .ox-message-bubble-actions,
  .ox-message-bubble:focus-within .ox-message-bubble-actions { opacity: 1; pointer-events: auto; }
  @media (hover: none) { .ox-message-bubble-actions { opacity: 1; pointer-events: auto; } }
  .ox-message-bubble-footer { margin-top: 0.25rem; }
  .ox-message-bubble-footer:empty { display: none; }
  @media (prefers-reduced-motion: reduce) { .ox-message-bubble-actions { transition: none; } }
`;

const classes = {
  root: ({ instance }: { instance: { mine(): boolean; first(): boolean; last(): boolean; variant(): string } }) => [
    'ox-message-bubble p-component',
    { 'ox-message-bubble-mine': instance.mine(), 'ox-message-bubble-first': instance.first(), 'ox-message-bubble-last': instance.last(), 'ox-message-bubble-outlined': instance.variant() === 'outlined' },
  ],
  avatar: 'ox-message-bubble-avatar',
  body: 'ox-message-bubble-body',
  line: 'ox-message-bubble-line',
  box: 'ox-message-bubble-box',
  author: 'ox-message-bubble-author',
  content: 'ox-message-bubble-content',
  text: 'ox-message-bubble-text',
  meta: 'ox-message-bubble-meta',
  actions: 'ox-message-bubble-actions',
  footer: 'ox-message-bubble-footer',
};

@Injectable()
export class MessageBubbleStyle extends OxStyle {
  override name = 'oxmessagebubble';
  override tokens = messageBubbleTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MessageBubbleClasses {
  root = 'ox-message-bubble',
  avatar = 'ox-message-bubble-avatar',
  body = 'ox-message-bubble-body',
  line = 'ox-message-bubble-line',
  box = 'ox-message-bubble-box',
  author = 'ox-message-bubble-author',
  content = 'ox-message-bubble-content',
  text = 'ox-message-bubble-text',
  meta = 'ox-message-bubble-meta',
  actions = 'ox-message-bubble-actions',
  footer = 'ox-message-bubble-footer',
}
