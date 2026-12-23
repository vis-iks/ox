import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { activityFeedTokens } from './activity-feed-tokens';

/** The CSS of `ox-activity-feed`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-activity-feed { display: block; min-width: 0; font-size: dt('oxactivityfeed.root.fontSize'); }
  .ox-activity-feed-group + .ox-activity-feed-group { margin-top: dt('oxactivityfeed.day.gap'); }
  .ox-activity-feed-day {
    margin: 0 0 0.25rem;
    color: dt('oxactivityfeed.day.color');
    font-size: dt('oxactivityfeed.day.fontSize');
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .ox-activity-feed-list { position: relative; margin: 0; padding: 0; list-style: none; }
  .ox-activity-feed-item {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: start;
    gap: dt('oxactivityfeed.row.gap');
    padding: dt('oxactivityfeed.row.paddingY') 0;
  }
  /* The thread between the avatars. */
  .ox-activity-feed-item:not(:last-child)::before {
    content: '';
    position: absolute;
    inset-inline-start: calc(dt('oxactivityfeed.avatar.size') / 2);
    top: calc(dt('oxactivityfeed.row.paddingY') + dt('oxactivityfeed.avatar.size') + 0.125rem);
    bottom: calc(-1 * dt('oxactivityfeed.row.paddingY') + 0.125rem);
    width: 1px;
    background: dt('oxactivityfeed.thread.color');
  }
  .ox-activity-feed-avatar.p-avatar {
    width: dt('oxactivityfeed.avatar.size');
    height: dt('oxactivityfeed.avatar.size');
    font-size: dt('oxactivityfeed.avatar.fontSize');
  }
  .ox-activity-feed-system {
    display: grid;
    place-items: center;
    width: dt('oxactivityfeed.system.size');
    height: dt('oxactivityfeed.system.size');
    border-radius: 50%;
    background: dt('oxactivityfeed.system.background');
    color: dt('oxactivityfeed.system.color');
    font-size: 0.75rem;
  }
  /* The icon font sets 1rem on the icon itself. */
  .ox-activity-feed-system > .pi { font-size: inherit; }
  .ox-activity-feed-text { min-width: 0; padding-top: 0.25rem; }
  .ox-activity-feed-line, .ox-activity-feed-detail { margin: 0; overflow-wrap: anywhere; }
  .ox-activity-feed-line { color: dt('oxactivityfeed.action.color'); }
  .ox-activity-feed-actor { color: dt('oxactivityfeed.actor.color'); font-weight: 600; }
  .ox-activity-feed-entity { color: dt('oxactivityfeed.entity.color'); font-weight: 500; font-variant-numeric: tabular-nums; }
  .ox-activity-feed-link { text-decoration: none; }
  .ox-activity-feed-link:hover { text-decoration: underline; }
  a.ox-activity-feed-entity { color: dt('oxactivityfeed.entity.linkColor'); }
  .ox-activity-feed-detail { margin-top: 0.125rem; color: dt('oxactivityfeed.detail.color'); }
  .ox-activity-feed-time { padding-top: 0.25rem; color: dt('oxactivityfeed.time.color'); font-size: dt('oxactivityfeed.time.fontSize'); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ox-activity-feed-link:focus-visible, .ox-activity-feed-time:focus-visible { outline: 2px solid dt('oxactivityfeed.entity.linkColor'); outline-offset: 2px; border-radius: 2px; }
`;

const classes = {
  root: 'ox-activity-feed p-component',
  group: 'ox-activity-feed-group',
  day: 'ox-activity-feed-day',
  list: 'ox-activity-feed-list',
  item: 'ox-activity-feed-item',
  avatar: 'ox-activity-feed-avatar',
  system: 'ox-activity-feed-system',
  text: 'ox-activity-feed-text',
  line: 'ox-activity-feed-line',
  actor: ({ link }: { link: boolean }) => ['ox-activity-feed-actor', { 'ox-activity-feed-link': link }],
  entity: ({ link }: { link: boolean }) => ['ox-activity-feed-entity', { 'ox-activity-feed-link': link }],
  detail: 'ox-activity-feed-detail',
  time: 'ox-activity-feed-time',
};

@Injectable()
export class ActivityFeedStyle extends OxStyle {
  override name = 'oxactivityfeed';
  override tokens = activityFeedTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ActivityFeedClasses {
  root = 'ox-activity-feed',
  group = 'ox-activity-feed-group',
  day = 'ox-activity-feed-day',
  list = 'ox-activity-feed-list',
  item = 'ox-activity-feed-item',
  avatar = 'ox-activity-feed-avatar',
  system = 'ox-activity-feed-system',
  text = 'ox-activity-feed-text',
  line = 'ox-activity-feed-line',
  actor = 'ox-activity-feed-actor',
  entity = 'ox-activity-feed-entity',
  detail = 'ox-activity-feed-detail',
  time = 'ox-activity-feed-time',
}
