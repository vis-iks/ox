import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import type { MiniMonthDay } from './mini-month-model';
import { miniMonthTokens } from './mini-month-tokens';

/** The CSS of `ox-mini-month`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-mini-month { display: block; width: 100%; min-width: 0; max-width: dt('oxminimonth.root.maxWidth'); margin: 0 auto; }
  .ox-mini-month-header { display: flex; align-items: center; gap: 0.125rem; margin-bottom: 0.25rem; padding-left: 0.25rem; }
  .ox-mini-month-title {
    flex: 1 1 auto;
    font-size: dt('oxminimonth.title.fontSize');
    font-weight: 600;
    color: dt('oxminimonth.title.color');
  }
  .ox-mini-month-title::first-letter { text-transform: uppercase; }
  .ox-mini-month-nav {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: dt('oxminimonth.nav.size');
    height: dt('oxminimonth.nav.size');
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: dt('oxminimonth.nav.color');
    cursor: pointer;
  }
  .ox-mini-month-nav:hover { background: dt('oxminimonth.nav.hoverBackground'); }
  .ox-mini-month-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); row-gap: 2px; }
  .ox-mini-month-weekday {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 1.5rem;
    font-size: dt('oxminimonth.weekday.fontSize');
    color: dt('oxminimonth.weekday.color');
    text-transform: uppercase;
  }
  /* The column: it carries the band behind the days on screen. */
  .ox-mini-month-cell { display: flex; align-items: center; justify-content: center; height: dt('oxminimonth.day.size'); }
  .ox-mini-month-band { background: color-mix(in srgb, dt('oxminimonth.day.todayColor') dt('oxminimonth.band.tint'), transparent); }
  .ox-mini-month-band-start { border-start-start-radius: 999px; border-end-start-radius: 999px; }
  .ox-mini-month-band-end { border-start-end-radius: 999px; border-end-end-radius: 999px; }
  .ox-mini-month-day {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: dt('oxminimonth.day.size');
    height: dt('oxminimonth.day.size');
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    font: inherit;
    font-size: dt('oxminimonth.day.fontSize');
    font-variant-numeric: tabular-nums;
    color: dt('oxminimonth.day.color');
    text-decoration: none;
    cursor: pointer;
  }
  .ox-mini-month-day:hover { background: dt('oxminimonth.day.hoverBackground'); }
  .ox-mini-month-day:focus-visible,
  .ox-mini-month-nav:focus-visible { outline: 2px solid dt('oxminimonth.day.todayColor'); outline-offset: 1px; }
  .ox-mini-month-day-outside { color: dt('oxminimonth.day.outsideColor'); }
  .ox-mini-month-day-today { box-shadow: inset 0 0 0 1.5px dt('oxminimonth.day.todayColor'); color: dt('oxminimonth.day.todayColor'); font-weight: 700; }
  .ox-mini-month-day-selected,
  .ox-mini-month-day-selected:hover { background: dt('oxminimonth.day.selectedBackground'); box-shadow: none; color: dt('oxminimonth.day.selectedColor'); font-weight: 600; }
  .ox-mini-month-day-disabled { cursor: default; opacity: dt('oxminimonth.day.disabledOpacity'); text-decoration: line-through; }
  .ox-mini-month-day-disabled:hover { background: none; }
  /* Below the number, inside the circle, without changing the day's size. */
  .ox-mini-month-dot { position: absolute; bottom: 3px; left: 50%; width: 3px; height: 3px; margin-left: -1.5px; border-radius: 50%; background: currentColor; opacity: 0.6; }
`;

const classes = {
  root: 'ox-mini-month p-component',
  header: 'ox-mini-month-header',
  title: 'ox-mini-month-title',
  nav: 'ox-mini-month-nav',
  grid: 'ox-mini-month-grid',
  weekday: 'ox-mini-month-weekday',
  cell: ({ day }: { day: MiniMonthDay }) => ['ox-mini-month-cell', { 'ox-mini-month-band': day.band, 'ox-mini-month-band-start': day.bandStart, 'ox-mini-month-band-end': day.bandEnd }],
  day: ({ day }: { day: MiniMonthDay }) => ['ox-mini-month-day', { 'ox-mini-month-day-outside': day.outside, 'ox-mini-month-day-today': day.today, 'ox-mini-month-day-selected': day.selected, 'ox-mini-month-day-disabled': day.disabled }],
  dot: 'ox-mini-month-dot',
};

@Injectable()
export class MiniMonthStyle extends OxStyle {
  override name = 'oxminimonth';
  override tokens = miniMonthTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MiniMonthClasses {
  root = 'ox-mini-month',
  header = 'ox-mini-month-header',
  title = 'ox-mini-month-title',
  nav = 'ox-mini-month-nav',
  grid = 'ox-mini-month-grid',
  weekday = 'ox-mini-month-weekday',
  cell = 'ox-mini-month-cell',
  day = 'ox-mini-month-day',
  dot = 'ox-mini-month-dot',
}
