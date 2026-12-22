import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { notificationListTokens } from './notification-list-tokens';

/** The CSS of `ox-notification-list`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-notification-list { display: flex; flex-direction: column; min-width: 0; height: 100%; min-height: 0; }
  .ox-notification-list-header { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding-bottom: 0.75rem; border-bottom: 1px solid dt('oxnotificationlist.borderColor'); }
  .ox-notification-list-count { color: dt('oxnotificationlist.count.color'); font-size: dt('oxnotificationlist.count.fontSize'); }
  .ox-notification-list-body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
  .ox-notification-list-group { margin: 0; padding: 1rem 0 0.5rem; font-size: inherit; font-weight: inherit; }
  .ox-notification-list-group-text { color: dt('oxnotificationlist.group.color'); font-size: dt('oxnotificationlist.group.fontSize'); font-weight: 600; }
  .ox-notification-list-list { margin: 0; padding: 0; list-style: none; }
  .ox-notification-list-item { display: flex; align-items: start; gap: 0.5rem; padding: dt('oxnotificationlist.item.paddingY') 0; border-bottom: 1px solid dt('oxnotificationlist.borderColor'); }
  .ox-notification-list-dot { flex: none; width: 0.5rem; height: 0.5rem; margin-top: 0.375rem; border-radius: 50%; }
  .ox-notification-list-item-unread .ox-notification-list-dot { background: dt('oxnotificationlist.unread.dotColor'); }
  .ox-notification-list-text { flex: 1; min-width: 0; font-size: dt('oxnotificationlist.item.fontSize'); }
  .ox-notification-list-line { display: flex; align-items: baseline; gap: 0.75rem; }
  .ox-notification-list-title { flex: 1; min-width: 0; color: dt('oxnotificationlist.title.color'); text-decoration: none; overflow-wrap: anywhere; font-weight: 400; }
  a.ox-notification-list-title:hover { color: dt('oxnotificationlist.title.hoverColor'); }
  a.ox-notification-list-title:focus-visible { outline: 2px solid dt('oxnotificationlist.focusRingColor'); outline-offset: 2px; }
  .ox-notification-list-item-unread .ox-notification-list-title { font-weight: 600; }
  .ox-notification-list-time { flex: none; color: dt('oxnotificationlist.time.color'); font-size: dt('oxnotificationlist.time.fontSize'); white-space: nowrap; }
  .ox-notification-list-message { display: -webkit-box; margin: 0.25rem 0 0; overflow: hidden; color: dt('oxnotificationlist.message.color'); line-height: 1.45; overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .ox-notification-list-meta { display: flex; align-items: center; gap: 0.375rem; margin-top: 0.375rem; color: dt('oxnotificationlist.meta.color'); font-size: dt('oxnotificationlist.time.fontSize'); }
  .ox-notification-list-severity { font-size: dt('oxnotificationlist.time.fontSize'); }
  .ox-notification-list-severity-info { color: dt('oxnotificationlist.info.color'); }
  .ox-notification-list-severity-success { color: dt('oxnotificationlist.success.color'); }
  .ox-notification-list-severity-warn { color: dt('oxnotificationlist.warn.color'); }
  .ox-notification-list-severity-danger { color: dt('oxnotificationlist.danger.color'); }
  .ox-notification-list-severity-secondary { color: dt('oxnotificationlist.secondary.color'); }
  .ox-notification-list-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .ox-notification-list-empty { margin: 0; padding: 2rem 1rem; color: dt('oxnotificationlist.empty.color'); text-align: center; }
`;

const classes = {
  root: 'ox-notification-list p-component',
  header: 'ox-notification-list-header',
  count: 'ox-notification-list-count',
  markAll: 'ox-notification-list-mark-all',
  body: 'ox-notification-list-body',
  group: 'ox-notification-list-group',
  groupText: 'ox-notification-list-group-text',
  list: 'ox-notification-list-list',
  item: ({ unread }: { unread?: boolean }) => ['ox-notification-list-item', { 'ox-notification-list-item-unread': unread }],
  dot: 'ox-notification-list-dot',
  text: 'ox-notification-list-text',
  line: 'ox-notification-list-line',
  title: 'ox-notification-list-title',
  time: 'ox-notification-list-time',
  message: 'ox-notification-list-message',
  meta: 'ox-notification-list-meta',
  severity: ({ severity }: { severity: string }) => ['ox-notification-list-severity', `ox-notification-list-severity-${severity}`],
  srOnly: 'ox-notification-list-sr-only',
  toggle: 'ox-notification-list-toggle',
  empty: 'ox-notification-list-empty',
};

@Injectable()
export class NotificationListStyle extends OxStyle {
  override name = 'oxnotificationlist';
  override tokens = notificationListTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum NotificationListClasses {
  root = 'ox-notification-list',
  header = 'ox-notification-list-header',
  count = 'ox-notification-list-count',
  markAll = 'ox-notification-list-mark-all',
  body = 'ox-notification-list-body',
  group = 'ox-notification-list-group',
  groupText = 'ox-notification-list-group-text',
  list = 'ox-notification-list-list',
  item = 'ox-notification-list-item',
  dot = 'ox-notification-list-dot',
  text = 'ox-notification-list-text',
  line = 'ox-notification-list-line',
  title = 'ox-notification-list-title',
  time = 'ox-notification-list-time',
  message = 'ox-notification-list-message',
  meta = 'ox-notification-list-meta',
  severity = 'ox-notification-list-severity',
  srOnly = 'ox-notification-list-sr-only',
  toggle = 'ox-notification-list-toggle',
  empty = 'ox-notification-list-empty',
}
