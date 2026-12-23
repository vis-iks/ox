import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { announcementTokens } from './announcement-tokens';

/** The CSS of `ox-announcement`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-announcement { display: block; min-width: 0; container-type: inline-size; }
  /* The text of a p-message is as wide as its words; here the action and the close stand at the end. */
  .ox-announcement .p-message-text { flex: 1 1 auto; min-width: 0; font-weight: inherit; }
  .ox-announcement-content { display: flex; align-items: center; gap: dt('oxannouncement.content.gap'); min-height: dt('oxannouncement.content.minHeight'); min-width: 0; }
  .ox-announcement-icon { flex: none; font-size: dt('oxannouncement.icon.size'); }
  .ox-announcement-copy {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: baseline;
    gap: dt('oxannouncement.copy.gap');
    min-width: 0;
    overflow-wrap: anywhere;
    color: dt('oxannouncement.copy.color');
    line-height: dt('oxannouncement.copy.lineHeight');
  }
  .ox-announcement-title { font-weight: dt('oxannouncement.title.fontWeight'); }
  .ox-announcement-action { flex: none; text-decoration: none; }
  /* In the colour of the message, as the close button of a p-message. */
  .ox-announcement .ox-announcement-content .ox-announcement-action.p-button,
  .ox-announcement .ox-announcement-content .ox-announcement-close.p-button { color: inherit; }
  .ox-announcement .ox-announcement-content .ox-announcement-action.p-button:not(:disabled):hover,
  .ox-announcement .ox-announcement-content .ox-announcement-close.p-button:not(:disabled):hover { background: color-mix(in srgb, currentColor, transparent 90%); color: inherit; }
  .ox-announcement-content > p-button { display: flex; flex: none; }
  /* Its own width, not the window's: in a narrow column the action goes under the words, in line with them. */
  @container (max-width: 36rem) {
    .ox-announcement-content { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; row-gap: 0.25rem; }
    .ox-announcement-icon { grid-area: 1 / 1; margin-block-start: 0.5rem; }
    .ox-announcement-copy { grid-area: 1 / 2; margin-block-start: 0.375rem; }
    .ox-announcement-content > p-button { grid-area: 1 / 3; }
    .ox-announcement-action { grid-area: 2 / 2; justify-self: start; margin-inline-start: calc(-1 * dt('button.sm.padding.x')); }
  }
`;

const classes = {
  root: 'ox-announcement p-component',
  message: 'ox-announcement-box',
  content: 'ox-announcement-content',
  icon: 'ox-announcement-icon',
  copy: 'ox-announcement-copy',
  title: 'ox-announcement-title',
  text: 'ox-announcement-message',
  action: 'ox-announcement-action',
  close: 'ox-announcement-close',
};

@Injectable()
export class AnnouncementStyle extends OxStyle {
  override name = 'oxannouncement';
  override tokens = announcementTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum AnnouncementClasses {
  root = 'ox-announcement',
  message = 'ox-announcement-box',
  content = 'ox-announcement-content',
  icon = 'ox-announcement-icon',
  copy = 'ox-announcement-copy',
  title = 'ox-announcement-title',
  text = 'ox-announcement-message',
  action = 'ox-announcement-action',
  close = 'ox-announcement-close',
}
