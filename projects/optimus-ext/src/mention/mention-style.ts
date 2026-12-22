import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mentionTokens } from './mention-tokens';

/** The CSS of `ox-mention`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-mention { position: relative; display: block; }
  .ox-mention .p-textarea { width: 100%; vertical-align: top; }
  .ox-mention-autoresize .p-textarea { resize: none; }
  .ox-mention-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* The list lives in the CDK overlay layer, under the page's body: styled by class, not by position in the host. */
  .ox-mention-list {
    box-sizing: border-box;
    width: 100%;
    max-width: dt('oxmention.overlay.max.width');
    max-height: dt('oxmention.overlay.max.height');
    margin: 0;
    overflow-y: auto;
    padding: dt('oxmention.list.padding');
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: dt('oxmention.list.gap');
    background: dt('oxmention.overlay.background');
    border: 1px solid dt('oxmention.overlay.border.color');
    border-radius: dt('oxmention.overlay.border.radius');
    color: dt('oxmention.overlay.color');
    box-shadow: dt('oxmention.overlay.shadow');
  }
  .ox-mention-option {
    display: flex;
    align-items: center;
    gap: dt('oxmention.option.gap');
    padding: dt('oxmention.option.padding');
    border-radius: dt('oxmention.option.border.radius');
    color: dt('oxmention.option.color');
    cursor: pointer;
  }
  .ox-mention-option-active {
    background: dt('oxmention.option.focus.background');
    color: dt('oxmention.option.focus.color');
  }
  .ox-mention-label {
    overflow: hidden;
    font-weight: dt('oxmention.label.font.weight');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-mention-description {
    overflow: hidden;
    color: dt('oxmention.description.color');
    font-size: dt('oxmention.description.font.size');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const classes = {
  root: ({ instance }: { instance: { autoResize(): boolean } }) => ['ox-mention p-component', { 'ox-mention-autoresize': instance.autoResize() }],
  textarea: 'ox-mention-textarea',
  list: 'ox-mention-list',
  option: ({ active }: { active: boolean }) => ['ox-mention-option', { 'ox-mention-option-active': active }],
  label: 'ox-mention-label',
  description: 'ox-mention-description',
  status: 'ox-mention-hidden',
};

@Injectable()
export class MentionStyle extends OxStyle {
  override name = 'oxmention';
  override tokens = mentionTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MentionClasses {
  root = 'ox-mention',
  textarea = 'ox-mention-textarea',
  list = 'ox-mention-list',
  option = 'ox-mention-option',
  label = 'ox-mention-label',
  description = 'ox-mention-description',
}
