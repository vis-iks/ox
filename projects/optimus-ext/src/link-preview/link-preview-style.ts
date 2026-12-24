import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { linkPreviewTokens } from './link-preview-tokens';

/** The CSS of `ox-link-preview`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-link-preview { position: relative; display: block; box-sizing: border-box; max-width: 28rem; border: 1px solid dt('oxlinkpreview.border.color'); border-radius: dt('oxlinkpreview.border.radius'); background: dt('oxlinkpreview.background'); color: dt('oxlinkpreview.color'); overflow: hidden; }
  .ox-link-preview-link { display: flex; align-items: stretch; color: inherit; text-align: start; text-decoration: none; transition: background dt('oxlinkpreview.transition.duration'); }
  .ox-link-preview-link:hover { background: dt('oxlinkpreview.hover.background'); }
  .ox-link-preview-stack .ox-link-preview-link { flex-direction: column; }
  .ox-link-preview-image { flex: none; width: dt('oxlinkpreview.image.size'); min-height: dt('oxlinkpreview.image.size'); background: dt('oxlinkpreview.image.background'); object-fit: cover; }
  .ox-link-preview-row .ox-link-preview-image { align-self: stretch; height: auto; }
  .ox-link-preview-stack .ox-link-preview-image { width: 100%; aspect-ratio: 1.91; }
  .ox-link-preview-body { display: flex; flex: 1; flex-direction: column; justify-content: center; gap: dt('oxlinkpreview.body.gap'); min-width: 0; padding: dt('oxlinkpreview.body.padding'); }
  .ox-link-preview-closable .ox-link-preview-body { padding-inline-end: 2.75rem; }
  .ox-link-preview-title, .ox-link-preview-description { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
  .ox-link-preview-title { font-weight: dt('oxlinkpreview.title.font.weight'); }
  .ox-link-preview-site, .ox-link-preview-description { color: dt('oxlinkpreview.detail.color'); font-size: dt('oxlinkpreview.detail.font.size'); }
  .ox-link-preview-site { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-link-preview-close { position: absolute; inset-block-start: 0.25rem; inset-inline-end: 0.25rem; }
  .ox-link-preview-link { outline-color: transparent; }
  .ox-link-preview-link:focus-visible {
    box-shadow: dt('oxlinkpreview.focus.ring.shadow');
    outline: dt('oxlinkpreview.focus.ring.width') dt('oxlinkpreview.focus.ring.style') dt('oxlinkpreview.focus.ring.color');
    outline-offset: -1px;
  }
  @media (prefers-reduced-motion: reduce) { .ox-link-preview-link { transition: none; } }
`;

const classes = {
  root: ({ instance }: { instance: { layout(): string; closable(): boolean } }) => ['ox-link-preview p-component', `ox-link-preview-${instance.layout()}`, { 'ox-link-preview-closable': instance.closable() }],
  link: 'ox-link-preview-link',
  image: 'ox-link-preview-image',
  body: 'ox-link-preview-body',
  site: 'ox-link-preview-site',
  title: 'ox-link-preview-title',
  description: 'ox-link-preview-description',
  close: 'ox-link-preview-close',
};

@Injectable()
export class LinkPreviewStyle extends OxStyle {
  override name = 'oxlinkpreview';
  override tokens = linkPreviewTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum LinkPreviewClasses {
  root = 'ox-link-preview',
  link = 'ox-link-preview-link',
  image = 'ox-link-preview-image',
  body = 'ox-link-preview-body',
  site = 'ox-link-preview-site',
  title = 'ox-link-preview-title',
  description = 'ox-link-preview-description',
  close = 'ox-link-preview-close',
}
