import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { announcementTokens } from './announcement-tokens';

/** The CSS of `ox-announcement`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-announcement { display: block; min-width: 0; container-type: inline-size; }
  .ox-announcement-content { display: flex; align-items: center; gap: dt('oxannouncement.content.gap'); width: 100%; min-width: 0; }
  .ox-announcement-copy {
    display: flex;
    flex: 1 1 20rem;
    flex-wrap: wrap;
    align-items: baseline;
    gap: dt('oxannouncement.copy.gap');
    min-width: 0;
    overflow-wrap: anywhere;
    line-height: dt('oxannouncement.copy.lineHeight');
  }
  .ox-announcement-title { color: dt('oxannouncement.title.color'); font-weight: dt('oxannouncement.title.fontWeight'); }
  .ox-announcement-message { color: dt('oxannouncement.message.color'); }
  .ox-announcement-actions { display: flex; flex: 0 0 auto; align-items: center; gap: dt('oxannouncement.actions.gap'); margin-inline-start: auto; }
  /* An action that is a link looks like the button it is, not like a link. */
  .ox-announcement-action { text-decoration: none; line-height: normal; }
  /* Its own width, not the window's: a notice in a narrow column wraps the same way. */
  @container (max-width: 36rem) {
    .ox-announcement-content { flex-wrap: wrap; align-items: flex-start; }
    .ox-announcement-copy { flex-basis: 100%; }
    .ox-announcement-actions { justify-content: flex-end; width: 100%; }
  }
`;

const classes = {
  root: 'ox-announcement p-component',
  message: 'ox-announcement-box',
  content: 'ox-announcement-content',
  copy: 'ox-announcement-copy',
  title: 'ox-announcement-title',
  text: 'ox-announcement-message',
  actions: 'ox-announcement-actions',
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
  copy = 'ox-announcement-copy',
  title = 'ox-announcement-title',
  text = 'ox-announcement-message',
  actions = 'ox-announcement-actions',
  action = 'ox-announcement-action',
  close = 'ox-announcement-close',
}
