import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { messageComposerTokens } from './message-composer-tokens';

/** The CSS of `ox-message-composer`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-message-composer {
    position: relative;
    display: block;
    border-top: 1px solid dt('oxmessagecomposer.root.borderColor');
    background: dt('oxmessagecomposer.root.background');
    container-type: inline-size;
  }
  .ox-message-composer-bar { display: flex; align-items: flex-end; gap: dt('oxmessagecomposer.bar.gap'); padding: dt('oxmessagecomposer.bar.padding'); }
  .ox-message-composer-field { flex: 1 1 auto; min-width: 0; }
  /* Buttons sit on the field's last line: one control high. */
  .ox-message-composer-slot { display: flex; flex: none; align-items: center; gap: dt('oxmessagecomposer.bar.gap'); height: dt('oxmessagecomposer.button.size'); }
  .p-button.ox-message-composer-button.p-button-icon-only {
    flex: none;
    width: dt('oxmessagecomposer.button.size');
    height: dt('oxmessagecomposer.button.size');
    min-height: dt('oxmessagecomposer.button.size');
  }
  .ox-message-composer-send { margin-inline-start: 0.25rem; }
  .ox-message-composer-tools { display: flex; flex-wrap: wrap; align-items: center; gap: dt('oxmessagecomposer.bar.gap'); padding: 0.5rem 1rem 0; }
  .ox-message-composer-reply { display: flex; align-items: center; gap: dt('oxmessagecomposer.reply.gap'); padding: 0.5rem 1rem 0; }
  .ox-message-composer-reply-icon { color: dt('oxmessagecomposer.reply.accentColor'); }
  .ox-message-composer-reply-text {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
    padding-inline-start: 0.5rem;
    border-inline-start: 3px solid dt('oxmessagecomposer.reply.accentColor');
  }
  .ox-message-composer-reply-author { color: dt('oxmessagecomposer.reply.accentColor'); font-size: 0.75rem; font-weight: 600; }
  .ox-message-composer-reply-quote { overflow: hidden; color: dt('oxmessagecomposer.reply.textColor'); font-size: 0.8125rem; text-overflow: ellipsis; white-space: nowrap; }
  .ox-message-composer-files { display: flex; gap: 0.5rem; margin: 0; padding: 0.5rem 1rem 0; overflow-x: auto; list-style: none; }
  .ox-message-composer-file {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.375rem;
    max-width: dt('oxmessagecomposer.file.maxWidth');
    padding: 0.25rem 0.25rem 0.25rem 0.375rem;
    border: 1px solid dt('oxmessagecomposer.file.borderColor');
    border-radius: dt('oxmessagecomposer.file.borderRadius');
  }
  .ox-message-composer-file-preview { width: 2rem; height: 2rem; border-radius: 0.25rem; object-fit: cover; }
  .ox-message-composer-file-icon { color: dt('oxmessagecomposer.file.iconColor'); }
  .ox-message-composer-file-name { overflow: hidden; font-size: 0.8125rem; text-overflow: ellipsis; white-space: nowrap; }
  .ox-message-composer-drop {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border: 2px solid dt('oxmessagecomposer.drop.borderColor');
    background: dt('oxmessagecomposer.drop.background');
    color: dt('oxmessagecomposer.drop.color');
    font-weight: 600;
    pointer-events: none;
  }
  @container (max-width: 56rem) {
    .ox-message-composer-bar { padding: dt('oxmessagecomposer.bar.narrowPadding'); }
    .ox-message-composer-tools, .ox-message-composer-reply, .ox-message-composer-files { padding-inline: 0.875rem; }
  }
`;

const classes = {
  root: 'ox-message-composer p-component',
  reply: 'ox-message-composer-reply',
  replyIcon: 'ox-message-composer-reply-icon',
  replyText: 'ox-message-composer-reply-text',
  replyAuthor: 'ox-message-composer-reply-author',
  replyQuote: 'ox-message-composer-reply-quote',
  files: 'ox-message-composer-files',
  file: 'ox-message-composer-file',
  filePreview: 'ox-message-composer-file-preview',
  fileIcon: 'ox-message-composer-file-icon',
  fileName: 'ox-message-composer-file-name',
  tools: 'ox-message-composer-tools',
  bar: 'ox-message-composer-bar',
  slot: 'ox-message-composer-slot',
  field: 'ox-message-composer-field',
  button: 'ox-message-composer-button',
  send: 'ox-message-composer-button ox-message-composer-send',
  drop: 'ox-message-composer-drop',
};

@Injectable()
export class MessageComposerStyle extends OxStyle {
  override name = 'oxmessagecomposer';
  override tokens = messageComposerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MessageComposerClasses {
  root = 'ox-message-composer',
  reply = 'ox-message-composer-reply',
  replyIcon = 'ox-message-composer-reply-icon',
  replyText = 'ox-message-composer-reply-text',
  replyAuthor = 'ox-message-composer-reply-author',
  replyQuote = 'ox-message-composer-reply-quote',
  files = 'ox-message-composer-files',
  file = 'ox-message-composer-file',
  filePreview = 'ox-message-composer-file-preview',
  fileIcon = 'ox-message-composer-file-icon',
  fileName = 'ox-message-composer-file-name',
  tools = 'ox-message-composer-tools',
  bar = 'ox-message-composer-bar',
  slot = 'ox-message-composer-slot',
  field = 'ox-message-composer-field',
  button = 'ox-message-composer-button',
  send = 'ox-message-composer-send',
  drop = 'ox-message-composer-drop',
}
