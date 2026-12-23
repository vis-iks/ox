import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { messageThreadTokens } from './message-thread-tokens';

/** The CSS of `ox-message-thread`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-message-thread { position: relative; display: flex; flex-direction: column; min-height: 0; min-width: 0; background: dt('oxmessagethread.background'); color: dt('oxmessagethread.color'); }
  .ox-message-thread-scroll { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; padding: 0 1rem 1rem; overflow-y: auto; }
  .ox-message-thread-day-group { display: flex; flex: none; flex-direction: column; min-width: 0; }
  .ox-message-thread-day,
  .ox-message-thread-unread { display: flex; align-items: center; gap: dt('oxmessagethread.divider.gap'); padding: 0.75rem 0; color: dt('oxmessagethread.divider.color'); font-size: dt('oxmessagethread.divider.font.size'); }
  .ox-message-thread-day::before,
  .ox-message-thread-day::after,
  .ox-message-thread-unread::before,
  .ox-message-thread-unread::after { content: ''; flex: 1; border-top: 1px solid dt('oxmessagethread.divider.border.color'); }
  /* A day sticks inside its own group, so the next one pushes it out. Its ground is the thread's, so messages pass under it unseen. */
  .ox-message-thread-day { position: sticky; top: 0; z-index: 2; background: dt('oxmessagethread.background'); }
  .ox-message-thread-unread { color: dt('oxmessagethread.unread.color'); font-weight: dt('oxmessagethread.unread.font.weight'); }
  .ox-message-thread-unread::before,
  .ox-message-thread-unread::after { border-color: currentColor; }
  .ox-message-thread-note { align-self: center; max-width: 85%; margin: 0.75rem 0; color: dt('oxmessagethread.muted.color'); font-size: dt('oxmessagethread.divider.font.size'); text-align: center; }
  .ox-message-thread-older { display: flex; align-items: center; align-self: center; gap: 0.5rem; margin: 0.75rem 0 0; color: dt('oxmessagethread.muted.color'); font-size: dt('oxmessagethread.divider.font.size'); }
  .ox-message-thread-empty { margin: auto; color: dt('oxmessagethread.muted.color'); }
  .ox-message-thread-latest { position: absolute; inset-inline-end: 1.25rem; bottom: 1rem; }
  .ox-message-thread-message { display: flow-root; flex: none; margin-top: 0.125rem; border-radius: dt('oxmessagethread.message.border.radius'); }
  .ox-message-thread-message-first { margin-top: 0.75rem; }
  .ox-message-thread-day + .ox-message-thread-message-first,
  .ox-message-thread-unread + .ox-message-thread-message-first { margin-top: 0; }
  .ox-message-thread-message-flash { animation: ox-message-thread-flash 1.6s ease-out; }
  @keyframes ox-message-thread-flash { 0%, 40% { background: dt('oxmessagethread.message.highlight.background'); } 100% { background: transparent; } }
  @media (prefers-reduced-motion: reduce) { .ox-message-thread-message-flash { animation: none; background: dt('oxmessagethread.message.highlight.background'); } }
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
  message: ({ first, flash }: { first: boolean; flash: boolean }) => ['ox-message-thread-message', { 'ox-message-thread-message-first': first, 'ox-message-thread-message-flash': flash }],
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
  empty = 'ox-message-thread-empty',
  latest = 'ox-message-thread-latest',
}
