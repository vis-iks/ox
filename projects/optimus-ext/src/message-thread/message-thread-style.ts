import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { messageThreadTokens } from './message-thread-tokens';

/** The CSS of `ox-message-thread`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-message-thread { position: relative; display: flex; flex-direction: column; min-height: 0; min-width: 0; }
  .ox-message-thread-scroll { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; padding: 0.5rem 1rem 1rem; overflow-y: auto; background: dt('oxmessagethread.scroll.background'); }
  /* The label of a day sticks inside its own day, so the next day pushes it out. */
  .ox-message-thread-day-group { display: flex; flex: none; flex-direction: column; min-width: 0; }
  .ox-message-thread-day,
  .ox-message-thread-unread { position: sticky; top: 0; z-index: 2; display: flex; justify-content: center; margin: 0.75rem 0 0.25rem; pointer-events: none; }
  .ox-message-thread-day-text,
  .ox-message-thread-unread-text { padding: 0.1875rem 0.625rem; border: 1px solid dt('oxmessagethread.divider.borderColor'); border-radius: 999px; background: dt('oxmessagethread.divider.background'); color: dt('oxmessagethread.divider.color'); font-size: dt('oxmessagethread.divider.fontSize'); font-weight: 500; }
  .ox-message-thread-unread { position: static; }
  .ox-message-thread-unread-text { border-color: transparent; background: dt('oxmessagethread.unread.background'); color: dt('oxmessagethread.unread.color'); }
  .ox-message-thread-note { align-self: center; max-width: 85%; margin: 0.5rem 0; padding: 0.25rem 0.75rem; border-radius: 999px; background: dt('oxmessagethread.note.background'); color: dt('oxmessagethread.note.color'); font-size: dt('oxmessagethread.divider.fontSize'); text-align: center; }
  .ox-message-thread-older { display: flex; align-items: center; align-self: center; gap: 0.375rem; margin: 0; color: dt('oxmessagethread.muted.color'); font-size: dt('oxmessagethread.divider.fontSize'); }
  .ox-message-thread-empty { margin: auto; color: dt('oxmessagethread.muted.color'); }
  .ox-message-thread-latest { position: absolute; inset-inline-end: 1.25rem; bottom: 1rem; }
  .ox-message-thread-message { display: flex; align-items: flex-start; gap: 0.5rem; max-width: min(42rem, 75%); margin-top: 2px; }
  .ox-message-thread-message-first { margin-top: 0.625rem; }
  .ox-message-thread-message-mine { align-self: flex-end; }
  @media (max-width: 56rem) { .ox-message-thread-message { max-width: 85%; } }
  .ox-message-thread-avatar { flex: none; width: 2rem; }
  .ox-message-thread-avatar-text { display: inline-flex; align-items: center; justify-content: center; width: 2rem; height: 2rem; border-radius: 50%; background: dt('oxmessagethread.avatar.background'); color: dt('oxmessagethread.avatar.color'); font-size: 0.8125rem; font-weight: 600; }
  .ox-message-thread-body { display: flex; flex-direction: column; min-width: 0; }
  .ox-message-thread-message-mine .ox-message-thread-body { align-items: flex-end; }
  .ox-message-thread-line { position: relative; display: flex; min-width: 0; max-width: 100%; }
  .ox-message-thread-bubble { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; padding: 0.375rem 0.625rem; border-radius: dt('oxmessagethread.bubble.borderRadius'); background: dt('oxmessagethread.bubble.in.background'); color: dt('oxmessagethread.bubble.color'); font-size: dt('oxmessagethread.bubble.fontSize'); }
  .ox-message-thread-message:not(.ox-message-thread-message-mine):not(.ox-message-thread-message-first) .ox-message-thread-bubble { border-start-start-radius: dt('oxmessagethread.bubble.joinedRadius'); }
  .ox-message-thread-message:not(.ox-message-thread-message-mine):not(.ox-message-thread-message-last) .ox-message-thread-bubble { border-end-start-radius: dt('oxmessagethread.bubble.joinedRadius'); }
  .ox-message-thread-message-mine:not(.ox-message-thread-message-first) .ox-message-thread-bubble { border-start-end-radius: dt('oxmessagethread.bubble.joinedRadius'); }
  .ox-message-thread-message-mine:not(.ox-message-thread-message-last) .ox-message-thread-bubble { border-end-end-radius: dt('oxmessagethread.bubble.joinedRadius'); }
  .ox-message-thread-message-mine .ox-message-thread-bubble { background: dt('oxmessagethread.bubble.out.background'); }
  .ox-message-thread-message-flash .ox-message-thread-bubble { animation: ox-message-thread-flash 1.6s ease-out; }
  @keyframes ox-message-thread-flash { 0%, 40% { outline: 2px solid dt('oxmessagethread.focusRingColor'); } 100% { outline: 2px solid transparent; } }
  @media (prefers-reduced-motion: reduce) { .ox-message-thread-message-flash .ox-message-thread-bubble { animation: none; outline: 2px solid dt('oxmessagethread.focusRingColor'); } }
  .ox-message-thread-author { overflow: hidden; color: dt('oxmessagethread.author.color'); font-size: 0.8125rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
  .ox-message-thread-text { min-width: 0; overflow-wrap: anywhere; white-space: pre-wrap; }
  .ox-message-thread-bubble-deleted .ox-message-thread-text { color: dt('oxmessagethread.muted.color'); font-style: italic; }
  .ox-message-thread-quote { display: flex; flex-direction: column; min-width: 0; padding: 0.25rem 0.5rem; border: 0; border-inline-start: 3px solid dt('oxmessagethread.quote.borderColor'); border-radius: 0.375rem; background: dt('oxmessagethread.quote.background'); color: dt('oxmessagethread.bubble.color'); font: inherit; text-align: start; cursor: pointer; }
  .ox-message-thread-quote:hover { background: dt('oxmessagethread.quote.hoverBackground'); }
  .ox-message-thread-quote-author { color: dt('oxmessagethread.author.color'); font-size: 0.75rem; font-weight: 600; }
  .ox-message-thread-quote-text { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; color: dt('oxmessagethread.muted.color'); font-size: 0.8125rem; }
  .ox-message-thread-images { display: flex; flex-direction: column; gap: 0.25rem; }
  .ox-message-thread-images-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 9rem)); }
  .ox-message-thread-image { display: block; padding: 0; border: 0; border-radius: 0.5rem; background: none; overflow: hidden; cursor: zoom-in; }
  .ox-message-thread-image img { display: block; width: 100%; max-width: 18rem; max-height: 14rem; object-fit: cover; }
  .ox-message-thread-file { display: flex; align-items: center; gap: 0.5rem; min-width: 0; padding: 0.375rem 0.5rem; border: 1px solid dt('oxmessagethread.divider.borderColor'); border-radius: 0.5rem; background: dt('oxmessagethread.quote.background'); color: dt('oxmessagethread.bubble.color'); font: inherit; text-align: start; cursor: pointer; }
  .ox-message-thread-file-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-message-thread-file-size { color: dt('oxmessagethread.muted.color'); font-size: 0.75rem; font-variant-numeric: tabular-nums; }
  .ox-message-thread-quote:focus-visible,
  .ox-message-thread-image:focus-visible,
  .ox-message-thread-file:focus-visible,
  .ox-message-thread-quick-item:focus-visible,
  .ox-message-thread-reaction:focus-visible { outline: 2px solid dt('oxmessagethread.focusRingColor'); outline-offset: 1px; }
  .ox-message-thread-meta { display: flex; align-items: center; align-self: flex-end; gap: 0.25rem; color: dt('oxmessagethread.muted.color'); font-size: 0.6875rem; font-variant-numeric: tabular-nums; line-height: 1; white-space: nowrap; }
  .ox-message-thread-actions { position: absolute; top: -1rem; inset-inline-end: 0.25rem; z-index: 1; display: flex; gap: 0.125rem; padding: 0.125rem; border: 1px solid dt('oxmessagethread.divider.borderColor'); border-radius: 999px; background: dt('oxmessagethread.divider.background'); opacity: 0; pointer-events: none; }
  .ox-message-thread-message:hover .ox-message-thread-actions,
  .ox-message-thread-message:focus-within .ox-message-thread-actions { opacity: 1; pointer-events: auto; }
  @media (hover: none) { .ox-message-thread-actions { opacity: 1; pointer-events: auto; } }
  .ox-message-thread-message-mine .ox-message-thread-actions { inset-inline-end: auto; inset-inline-start: 0.25rem; }
  .ox-message-thread-quick { display: flex; gap: 0.125rem; }
  .ox-message-thread-quick-item { width: 2.25rem; height: 2.25rem; padding: 0; border: 0; border-radius: 50%; background: none; font-size: 1.25rem; cursor: pointer; }
  .ox-message-thread-quick-item:hover { background: dt('oxmessagethread.hoverBackground'); }
  .ox-message-thread-quick-item-on { background: dt('oxmessagethread.unread.background'); }
  .ox-message-thread-reactions { position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: 0.25rem; margin: -0.375rem 0.5rem 0; }
  .ox-message-thread-reaction { display: inline-flex; align-items: center; gap: 0.25rem; height: 1.375rem; padding: 0 0.375rem; border: 1px solid dt('oxmessagethread.divider.borderColor'); border-radius: 999px; background: dt('oxmessagethread.divider.background'); color: dt('oxmessagethread.bubble.color'); font: inherit; font-size: 0.75rem; cursor: pointer; }
  .ox-message-thread-reaction:hover:not(:disabled) { background: dt('oxmessagethread.hoverBackground'); }
  .ox-message-thread-reaction:disabled { cursor: default; }
  .ox-message-thread-reaction-mine { border-color: dt('oxmessagethread.quote.borderColor'); background: dt('oxmessagethread.unread.background'); }
  .ox-message-thread-reaction-count { color: dt('oxmessagethread.muted.color'); font-size: 0.6875rem; font-variant-numeric: tabular-nums; }
`;

const classes = {
  root: 'ox-message-thread p-component',
  scroll: 'ox-message-thread-scroll',
  older: 'ox-message-thread-older',
  dayGroup: 'ox-message-thread-day-group',
  day: 'ox-message-thread-day',
  dayText: 'ox-message-thread-day-text',
  unread: 'ox-message-thread-unread',
  unreadText: 'ox-message-thread-unread-text',
  note: 'ox-message-thread-note',
  message: ({ mine, first, last, flash }: { mine?: boolean; first?: boolean; last?: boolean; flash?: boolean }) => [
    'ox-message-thread-message',
    { 'ox-message-thread-message-mine': mine, 'ox-message-thread-message-first': first, 'ox-message-thread-message-last': last, 'ox-message-thread-message-flash': flash },
  ],
  avatar: 'ox-message-thread-avatar',
  avatarText: 'ox-message-thread-avatar-text',
  body: 'ox-message-thread-body',
  line: 'ox-message-thread-line',
  bubble: ({ deleted }: { deleted?: boolean }) => ['ox-message-thread-bubble', { 'ox-message-thread-bubble-deleted': deleted }],
  author: 'ox-message-thread-author',
  quote: 'ox-message-thread-quote',
  quoteAuthor: 'ox-message-thread-quote-author',
  quoteText: 'ox-message-thread-quote-text',
  images: ({ grid }: { grid?: boolean }) => ['ox-message-thread-images', { 'ox-message-thread-images-grid': grid }],
  image: 'ox-message-thread-image',
  file: 'ox-message-thread-file',
  fileName: 'ox-message-thread-file-name',
  fileSize: 'ox-message-thread-file-size',
  text: 'ox-message-thread-text',
  meta: 'ox-message-thread-meta',
  actions: 'ox-message-thread-actions',
  action: 'ox-message-thread-action',
  quick: 'ox-message-thread-quick',
  quickItem: ({ on }: { on?: boolean }) => ['ox-message-thread-quick-item', { 'ox-message-thread-quick-item-on': on }],
  reactions: 'ox-message-thread-reactions',
  reaction: ({ mine }: { mine?: boolean }) => ['ox-message-thread-reaction', { 'ox-message-thread-reaction-mine': mine }],
  reactionCount: 'ox-message-thread-reaction-count',
  empty: 'ox-message-thread-empty',
  latest: 'ox-message-thread-latest',
};

@Injectable()
export class MessageThreadStyle extends OxStyle {
  override name = 'oxmessagethread';
  override tokens = messageThreadTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MessageThreadClasses {
  root = 'ox-message-thread',
  scroll = 'ox-message-thread-scroll',
  older = 'ox-message-thread-older',
  dayGroup = 'ox-message-thread-day-group',
  day = 'ox-message-thread-day',
  dayText = 'ox-message-thread-day-text',
  unread = 'ox-message-thread-unread',
  unreadText = 'ox-message-thread-unread-text',
  note = 'ox-message-thread-note',
  message = 'ox-message-thread-message',
  avatar = 'ox-message-thread-avatar',
  avatarText = 'ox-message-thread-avatar-text',
  body = 'ox-message-thread-body',
  line = 'ox-message-thread-line',
  bubble = 'ox-message-thread-bubble',
  author = 'ox-message-thread-author',
  quote = 'ox-message-thread-quote',
  quoteAuthor = 'ox-message-thread-quote-author',
  quoteText = 'ox-message-thread-quote-text',
  images = 'ox-message-thread-images',
  image = 'ox-message-thread-image',
  file = 'ox-message-thread-file',
  fileName = 'ox-message-thread-file-name',
  fileSize = 'ox-message-thread-file-size',
  text = 'ox-message-thread-text',
  meta = 'ox-message-thread-meta',
  actions = 'ox-message-thread-actions',
  action = 'ox-message-thread-action',
  quick = 'ox-message-thread-quick',
  quickItem = 'ox-message-thread-quick-item',
  reactions = 'ox-message-thread-reactions',
  reaction = 'ox-message-thread-reaction',
  reactionCount = 'ox-message-thread-reaction-count',
  empty = 'ox-message-thread-empty',
  latest = 'ox-message-thread-latest',
}
