import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { calendarTokens } from './calendar-tokens';

/** The CSS of `ox-calendar`, in Optimus's form: classes named per element, values as `dt()` tokens. It folds by its own width, not the window's. */
const style = `
  .ox-calendar {
    display: block;
    height: 100%;
    min-width: 0;
    min-height: 0;
    container-type: inline-size;
    background: dt('oxcalendar.root.background');
    color: dt('oxcalendar.root.color');
  }
  .ox-calendar-body { display: flex; height: 100%; min-height: 0; }
  .ox-calendar-side {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: dt('oxcalendar.side.gap');
    box-sizing: border-box;
    width: dt('oxcalendar.side.width');
    padding: dt('oxcalendar.side.padding');
    overflow: hidden auto;
    border-inline-end: 1px solid dt('oxcalendar.root.borderColor');
  }
  .ox-calendar-main { display: flex; flex: 1 1 0; flex-direction: column; min-width: 0; min-height: 0; }
  .ox-calendar-bar {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxcalendar.bar.gap');
    box-sizing: border-box;
    min-height: dt('oxcalendar.bar.minHeight');
    padding: dt('oxcalendar.bar.padding');
    border-bottom: 1px solid dt('oxcalendar.root.borderColor');
  }
  .ox-calendar-steps { display: inline-flex; }
  .ox-calendar-title {
    flex: 1 1 10rem;
    min-width: 0;
    overflow: hidden;
    font-size: dt('oxcalendar.title.fontSize');
    font-weight: dt('oxcalendar.title.fontWeight');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-calendar-title::first-letter { text-transform: uppercase; }
  .ox-calendar-actions { display: flex; align-items: center; gap: dt('oxcalendar.bar.gap'); }
  .ox-calendar-actions:empty { display: none; }
  .ox-calendar-view { display: flex; flex: 1 1 0; flex-direction: column; min-height: 0; }
  .ox-calendar-view > * { flex: 1 1 0; min-height: 0; }

  .ox-calendar-list { display: flex; flex-direction: column; gap: dt('oxcalendar.list.gap'); margin: 0; padding: 0; border: 0; font-size: dt('oxcalendar.list.fontSize'); }
  .ox-calendar-list-title { padding: 0 0 0.5rem; font-size: dt('oxcalendar.list.titleFontSize'); font-weight: 600; color: dt('oxcalendar.list.titleColor'); }
  .ox-calendar-item { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .ox-calendar-item-label { display: flex; flex: 1 1 auto; align-items: center; gap: 0.5rem; min-width: 0; cursor: pointer; }
  .ox-calendar-item-icon { display: inline-flex; flex: none; color: var(--hue); }
  .ox-calendar-item-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  /* The views as buttons where they fit, else as a select; the hidden one is out of the tab order too. */
  .ox-calendar-views-select { display: none; }
  @container (max-width: 60rem) {
    .ox-calendar-side { display: none; }
  }
  @container (max-width: 44rem) {
    .ox-calendar-views { display: none; }
    .ox-calendar-views-select { display: inline-flex; }
    .ox-calendar-title { order: -1; flex-basis: 100%; }
    .ox-calendar-actions { margin-inline-start: auto; }
  }
`;

const classes = {
  root: 'ox-calendar p-component',
  body: 'ox-calendar-body',
  side: 'ox-calendar-side',
  main: 'ox-calendar-main',
  bar: 'ox-calendar-bar',
  steps: 'ox-calendar-steps',
  title: 'ox-calendar-title',
  actions: 'ox-calendar-actions',
  views: 'ox-calendar-views',
  viewsSelect: 'ox-calendar-views-select',
  view: 'ox-calendar-view',
  list: 'ox-calendar-list',
  listTitle: 'ox-calendar-list-title',
  item: 'ox-calendar-item',
  itemLabel: 'ox-calendar-item-label',
  itemIcon: 'ox-calendar-item-icon',
  itemName: 'ox-calendar-item-name',
};

@Injectable()
export class CalendarStyle extends OxStyle {
  override name = 'oxcalendar';
  override tokens = calendarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CalendarClasses {
  root = 'ox-calendar',
  body = 'ox-calendar-body',
  side = 'ox-calendar-side',
  main = 'ox-calendar-main',
  bar = 'ox-calendar-bar',
  steps = 'ox-calendar-steps',
  title = 'ox-calendar-title',
  actions = 'ox-calendar-actions',
  views = 'ox-calendar-views',
  viewsSelect = 'ox-calendar-views-select',
  view = 'ox-calendar-view',
  list = 'ox-calendar-list',
  listTitle = 'ox-calendar-list-title',
  item = 'ox-calendar-item',
  itemLabel = 'ox-calendar-item-label',
  itemIcon = 'ox-calendar-item-icon',
  itemName = 'ox-calendar-item-name',
}
