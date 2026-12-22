import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { scoreBreakdownTokens } from './score-breakdown-tokens';

/** The CSS of `ox-score-breakdown`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-score-breakdown {
    display: flex;
    flex-direction: column;
    gap: dt('oxscorebreakdown.root.gap');
  }
  .ox-score-breakdown-header {
    display: flex;
    align-items: center;
    gap: dt('oxscorebreakdown.header.gap');
  }
  .ox-score-breakdown-score {
    display: inline-grid;
    place-items: center;
    min-width: dt('oxscorebreakdown.score.size');
    height: dt('oxscorebreakdown.score.size');
    padding: 0 dt('oxscorebreakdown.score.padding');
    border-radius: dt('oxscorebreakdown.score.border.radius');
    background: dt('oxscorebreakdown.score.background');
    color: dt('oxscorebreakdown.score.color');
    font-size: dt('oxscorebreakdown.score.font.size');
    font-weight: dt('oxscorebreakdown.score.font.weight');
  }
  .ox-score-breakdown-text {
    display: flex;
    flex-direction: column;
  }
  .ox-score-breakdown-label { font-weight: dt('oxscorebreakdown.label.font.weight'); }
  .ox-score-breakdown-caption {
    color: dt('oxscorebreakdown.caption.color');
    font-size: dt('oxscorebreakdown.caption.font.size');
  }
  .ox-score-breakdown-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(dt('oxscorebreakdown.list.column.min.width'), 1fr));
    gap: dt('oxscorebreakdown.list.gap');
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ox-score-breakdown-item {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: dt('oxscorebreakdown.item.gap');
    font-size: dt('oxscorebreakdown.item.font.size');
  }
  .ox-score-breakdown-value { font-weight: dt('oxscorebreakdown.value.font.weight'); }
  .ox-score-breakdown-bar {
    grid-column: 1 / -1;
    height: dt('oxscorebreakdown.bar.height');
    overflow: hidden;
    border-radius: dt('oxscorebreakdown.bar.border.radius');
    background: dt('oxscorebreakdown.bar.background');
  }
  .ox-score-breakdown-fill {
    display: block;
    height: 100%;
    background: dt('oxscorebreakdown.fill.background');
  }
  .ox-score-breakdown-fill-top { background: dt('oxscorebreakdown.fill.top.background'); }
`;

const classes = {
  root: 'ox-score-breakdown p-component',
  header: 'ox-score-breakdown-header',
  score: 'ox-score-breakdown-score',
  text: 'ox-score-breakdown-text',
  label: 'ox-score-breakdown-label',
  caption: 'ox-score-breakdown-caption',
  list: 'ox-score-breakdown-list',
  item: 'ox-score-breakdown-item',
  itemLabel: 'ox-score-breakdown-item-label',
  value: 'ox-score-breakdown-value',
  bar: 'ox-score-breakdown-bar',
  fill: 'ox-score-breakdown-fill',
};

@Injectable()
export class ScoreBreakdownStyle extends OxStyle {
  override name = 'oxscorebreakdown';
  override tokens = scoreBreakdownTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ScoreBreakdownClasses {
  root = 'ox-score-breakdown',
  header = 'ox-score-breakdown-header',
  score = 'ox-score-breakdown-score',
  text = 'ox-score-breakdown-text',
  label = 'ox-score-breakdown-label',
  caption = 'ox-score-breakdown-caption',
  list = 'ox-score-breakdown-list',
  item = 'ox-score-breakdown-item',
  itemLabel = 'ox-score-breakdown-item-label',
  value = 'ox-score-breakdown-value',
  bar = 'ox-score-breakdown-bar',
  fill = 'ox-score-breakdown-fill',
  fillTop = 'ox-score-breakdown-fill-top',
}
