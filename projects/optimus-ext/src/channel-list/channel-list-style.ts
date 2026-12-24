import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { channelListTokens } from './channel-list-tokens';

/** The CSS of `ox-channel-list`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-channel-list { display: flex; flex-direction: column; gap: dt('oxchannellist.gap'); }
  .ox-channel-list-items { display: flex; flex-direction: column; gap: 1px; margin: 0; padding: 0; list-style: none; }
  .ox-channel-list-heading, .ox-channel-list-channel { display: flex; align-items: center; box-sizing: border-box; width: 100%; border: 0 none; border-radius: dt('oxchannellist.channel.border.radius'); background: none; font: inherit; text-align: start; cursor: pointer; transition: background dt('oxchannellist.transition.duration'), color dt('oxchannellist.transition.duration'); }
  .ox-channel-list-header { display: flex; align-items: center; }
  .ox-channel-list-header > .ox-channel-list-heading { flex: 1; min-width: 0; }
  .ox-channel-list-items > .cdk-drag-placeholder { opacity: 0.4; }
  .ox-channel-list-items.cdk-drop-list-dragging > li:not(.cdk-drag-placeholder) { transition: transform dt('oxchannellist.transition.duration'); }
  .cdk-drag-preview > .ox-channel-list-channel { border-radius: dt('oxchannellist.channel.border.radius'); background: dt('oxchannellist.channel.hover.background'); color: dt('oxchannellist.channel.hover.color'); }
  .ox-channel-list-heading { gap: 0.375rem; padding: dt('oxchannellist.heading.padding'); color: dt('oxchannellist.heading.color'); font-size: dt('oxchannellist.heading.font.size'); font-weight: dt('oxchannellist.heading.font.weight'); }
  .ox-channel-list-heading:hover { color: dt('oxchannellist.channel.hover.color'); }
  .ox-channel-list-chevron { font-size: 0.75rem; transition: transform dt('oxchannellist.transition.duration'); }
  .ox-channel-list-folded .ox-channel-list-chevron { transform: rotate(-90deg); }
  .ox-channel-list-channel { gap: dt('oxchannellist.channel.gap'); padding: dt('oxchannellist.channel.padding'); color: dt('oxchannellist.channel.color'); }
  .ox-channel-list-channel:hover { background: dt('oxchannellist.channel.hover.background'); color: dt('oxchannellist.channel.hover.color'); }
  .ox-channel-list-unread { color: dt('oxchannellist.channel.unread.color'); font-weight: 600; }
  .ox-channel-list-muted:not(.ox-channel-list-selected, :hover, :focus-visible) { opacity: dt('oxchannellist.channel.muted.opacity'); }
  .ox-channel-list-selected { background: dt('oxchannellist.channel.selected.background'); color: dt('oxchannellist.channel.selected.color'); }
  .ox-channel-list-selected:hover { background: dt('oxchannellist.channel.selected.hover.background'); color: dt('oxchannellist.channel.selected.hover.color'); }
  .ox-channel-list-icon { flex: none; width: 1rem; font-size: 0.875rem; text-align: center; }
  .ox-channel-list-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-channel-list-dot { flex: none; width: dt('oxchannellist.dot.size'); height: dt('oxchannellist.dot.size'); border-radius: 50%; background: dt('oxchannellist.dot.background'); }
  .ox-channel-list-heading, .ox-channel-list-channel { outline-color: transparent; }
  .ox-channel-list-heading:focus-visible, .ox-channel-list-channel:focus-visible {
    box-shadow: dt('oxchannellist.focus.ring.shadow');
    outline: dt('oxchannellist.focus.ring.width') dt('oxchannellist.focus.ring.style') dt('oxchannellist.focus.ring.color');
    outline-offset: -1px;
  }
  @media (prefers-reduced-motion: reduce) { .ox-channel-list-heading, .ox-channel-list-channel, .ox-channel-list-chevron { transition: none; } }
`;

const classes = {
  root: 'ox-channel-list p-component',
  group: ({ folded }: { folded: boolean }) => ['ox-channel-list-group', { 'ox-channel-list-folded': folded }],
  header: 'ox-channel-list-header',
  heading: 'ox-channel-list-heading',
  chevron: 'ox-channel-list-chevron pi pi-chevron-down',
  items: 'ox-channel-list-items',
  channel: ({ channel, selected }: { channel: { unread?: boolean; mentions?: number; muted?: boolean }; selected: boolean }) => ['ox-channel-list-channel', { 'ox-channel-list-selected': selected, 'ox-channel-list-muted': channel.muted, 'ox-channel-list-unread': !channel.muted && (channel.unread || !!channel.mentions) }],
  icon: 'ox-channel-list-icon',
  name: 'ox-channel-list-name',
  dot: 'ox-channel-list-dot',
};

@Injectable()
export class ChannelListStyle extends OxStyle {
  override name = 'oxchannellist';
  override tokens = channelListTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ChannelListClasses {
  root = 'ox-channel-list',
  group = 'ox-channel-list-group',
  header = 'ox-channel-list-header',
  heading = 'ox-channel-list-heading',
  chevron = 'ox-channel-list-chevron',
  items = 'ox-channel-list-items',
  channel = 'ox-channel-list-channel',
  icon = 'ox-channel-list-icon',
  name = 'ox-channel-list-name',
  dot = 'ox-channel-list-dot',
}
