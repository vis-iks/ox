import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mediaCardTokens } from './media-card-tokens';

/** The CSS of `ox-media-card`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-media-card { position: relative; display: flex; flex-direction: column; gap: dt('oxmediacard.gap'); min-width: 0; color: dt('oxmediacard.color'); }
  .ox-media-card-picture { position: relative; border-radius: dt('oxmediacard.picture.border.radius'); background: dt('oxmediacard.picture.background'); overflow: hidden; }
  .ox-media-card-image { display: block; width: 100%; height: 100%; object-fit: cover; transition: scale dt('oxmediacard.transition.duration'); }
  .ox-media-card:hover .ox-media-card-image { scale: 1.02; }
  .ox-media-card-badge { position: absolute; inset-block-end: dt('oxmediacard.badge.inset'); inset-inline-end: dt('oxmediacard.badge.inset'); padding: dt('oxmediacard.badge.padding'); border-radius: dt('oxmediacard.badge.border.radius'); background: dt('oxmediacard.badge.background'); color: dt('oxmediacard.badge.color'); font-size: dt('oxmediacard.badge.font.size'); font-weight: dt('oxmediacard.badge.font.weight'); font-variant-numeric: tabular-nums; }
  .ox-media-card-live { inset-block: dt('oxmediacard.badge.inset') auto; inset-inline: dt('oxmediacard.badge.inset') auto; background: dt('oxmediacard.badge.live.background'); color: dt('oxmediacard.badge.live.color'); }
  .ox-media-card-progress { position: absolute; inset: auto 0 0; height: dt('oxmediacard.progress.height'); background: dt('oxmediacard.progress.track.background'); }
  .ox-media-card-progress-value { display: block; height: 100%; background: dt('oxmediacard.progress.background'); }
  .ox-media-card-body { display: flex; align-items: flex-start; gap: dt('oxmediacard.gap'); min-width: 0; }
  .ox-media-card-text { display: flex; flex: 1; flex-direction: column; gap: 0.125rem; min-width: 0; }
  .ox-media-card-title { display: -webkit-box; overflow: hidden; padding: 0; border: 0 none; border-radius: dt('oxmediacard.badge.border.radius'); background: none; color: inherit; font: inherit; font-weight: dt('oxmediacard.title.font.weight'); line-height: 1.35; text-align: start; text-decoration: none; overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 2; cursor: pointer; }
  .ox-media-card-title::after { content: ''; position: absolute; inset: 0; border-radius: dt('oxmediacard.picture.border.radius'); }
  .ox-media-card-detail { overflow: hidden; color: dt('oxmediacard.detail.color'); font-size: dt('oxmediacard.detail.font.size'); text-overflow: ellipsis; white-space: nowrap; }
  .ox-media-card-actions { position: relative; z-index: 1; display: flex; flex: none; }
  .ox-media-card-actions:empty { display: none; }
  .ox-media-card-title { outline: 0 none; }
  .ox-media-card-title:focus-visible::after {
    box-shadow: dt('oxmediacard.focus.ring.shadow');
    outline: dt('oxmediacard.focus.ring.width') dt('oxmediacard.focus.ring.style') dt('oxmediacard.focus.ring.color');
    outline-offset: dt('oxmediacard.focus.ring.offset');
  }
  .ox-media-card-title:focus-visible { overflow: visible; }
  @media (prefers-reduced-motion: reduce) { .ox-media-card-image { transition: none; } .ox-media-card:hover .ox-media-card-image { scale: none; } }
`;

const classes = {
  root: 'ox-media-card p-component',
  picture: 'ox-media-card-picture',
  image: 'ox-media-card-image',
  badge: ({ live }: { live: boolean }) => ['ox-media-card-badge', { 'ox-media-card-live': live }],
  progress: 'ox-media-card-progress',
  progressValue: 'ox-media-card-progress-value',
  body: 'ox-media-card-body',
  text: 'ox-media-card-text',
  title: 'ox-media-card-title',
  detail: 'ox-media-card-detail',
  actions: 'ox-media-card-actions',
};

@Injectable()
export class MediaCardStyle extends OxStyle {
  override name = 'oxmediacard';
  override tokens = mediaCardTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MediaCardClasses {
  root = 'ox-media-card',
  picture = 'ox-media-card-picture',
  image = 'ox-media-card-image',
  badge = 'ox-media-card-badge',
  progress = 'ox-media-card-progress',
  progressValue = 'ox-media-card-progress-value',
  body = 'ox-media-card-body',
  text = 'ox-media-card-text',
  title = 'ox-media-card-title',
  detail = 'ox-media-card-detail',
  actions = 'ox-media-card-actions',
}
