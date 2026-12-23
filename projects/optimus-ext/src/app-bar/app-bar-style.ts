import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { appBarTokens } from './app-bar-tokens';

/** A row of buttons folded to their icons: the words stay their accessible names. */
const iconButtons = (row: string): string => `
  ${row} { gap: 0.25rem; }
  :where(${row}) .p-button:is(:has(.p-button-icon), :has(> .pi)):not(.p-button-icon-only) { gap: 0.25rem; min-width: 2rem; padding-inline: 0.375rem; }
  :where(${row}) .p-button:is(:has(.p-button-icon), :has(> .pi)):not(.p-button-icon-only) :is(.p-button-label, span:not(.p-button-icon)) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }`;

/** The CSS of `ox-app-bar` and its parts, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-app-bar {
    display: flex;
    flex: none;
    align-items: center;
    gap: dt('oxappbar.root.gap');
    box-sizing: border-box;
    min-width: 0;
    height: dt('oxappbar.root.height');
    padding: 0 dt('oxappbar.root.padding');
    border-bottom: 1px solid dt('oxappbar.root.borderColor');
    background: dt('oxappbar.root.background');
    color: dt('oxappbar.root.color');
  }
  .ox-app-bar-phone { padding: 0 dt('oxappbar.root.phonePadding'); }
  .ox-app-bar-menu {
    flex: none;
    padding: 0.4rem;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: dt('oxappbar.root.mutedColor');
    font-size: 1.1rem;
    cursor: pointer;
  }
  .ox-app-bar-menu:hover { background: dt('oxappbar.button.hoverBackground'); }
  /* Basis 0: the page's part takes what the bar's end leaves, so long tabs scroll and the end stays in view. */
  .ox-app-bar-page { display: flex; flex: 1 1 0; align-self: stretch; align-items: center; gap: dt('oxappbar.page.gap'); min-width: 0; }
  .ox-app-bar-end { display: flex; flex: none; align-items: center; margin-left: auto; gap: dt('oxappbar.end.gap'); min-width: 0; }
  .ox-app-bar-phone .ox-app-bar-end { gap: dt('oxappbar.end.phoneGap'); }

  .ox-app-bar-title { display: flex; flex: none; align-items: center; gap: dt('oxappbar.title.gap'); min-width: 0; }
  .ox-app-bar-title > .pi { color: dt('oxappbar.root.mutedColor'); font-size: 1rem; }
  .ox-app-bar-title :is(h1, h2) {
    margin: 0;
    overflow: hidden;
    font-size: dt('oxappbar.title.fontSize');
    font-weight: dt('oxappbar.title.fontWeight');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-app-bar-phone .ox-app-bar-title > :is(.pi, .ox-app-bar-extra) { display: none; }

  .ox-app-bar-tabs {
    display: flex;
    flex: 0 1 auto;
    align-self: stretch;
    gap: dt('oxappbar.tabs.gap');
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .ox-app-bar-tabs a {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 0.375rem;
    margin-bottom: -1px;
    border-bottom: 2px solid transparent;
    color: dt('oxappbar.root.mutedColor');
    text-decoration: none;
    white-space: nowrap;
  }
  .ox-app-bar-tabs a:hover { color: dt('oxappbar.root.color'); }
  .ox-app-bar-tabs a:is(.active, [aria-current='page']) {
    border-bottom-color: dt('oxappbar.tabs.activeBorderColor');
    color: dt('oxappbar.tabs.activeColor');
    font-weight: dt('oxappbar.tabs.activeFontWeight');
  }
  .ox-app-bar-tabs a:focus-visible { outline: 2px solid dt('oxappbar.root.focusRingColor'); outline-offset: -2px; }
  /* The app's own parts before the page's tabs: places, not a second selected tab. */
  .ox-app-bar-sections { gap: 1rem; padding-right: 1rem; border-right: 1px solid dt('oxappbar.root.borderColor'); }
  .ox-app-bar-sections a { margin-bottom: 0; border-bottom: 0; }
  .ox-app-bar-sections a:is(.active, [aria-current='page']) { border-bottom: 0; font-weight: 650; }
  .ox-app-bar-sections-menu { display: none; }
  .ox-app-bar-scrolls { mask-image: linear-gradient(to right, transparent, #000 var(--ox-fade-start, 0px), #000 calc(100% - var(--ox-fade-end, 0px)), transparent); }

  .ox-app-bar-actions { display: flex; flex: none; align-items: center; gap: dt('oxappbar.actions.gap'); margin-left: auto; }
  ${iconButtons('.ox-app-bar-phone .ox-app-bar-actions')}
  @media (max-width: 100rem) { ${iconButtons('.ox-app-bar-actions-dense')} }

  /* Two rows: the title, the actions and the end on the first, the tabs under them, in the one bar. */
  .ox-app-bar-stacked:has(.ox-app-bar-tabs) { flex-wrap: wrap; height: auto; min-height: dt('oxappbar.root.height'); row-gap: 0; }
  .ox-app-bar-stacked .ox-app-bar-page { display: contents; }
  .ox-app-bar-stacked .ox-app-bar-title { flex: 1 1 0; min-height: dt('oxappbar.root.height'); }
  .ox-app-bar-stacked .ox-app-bar-tabs:not(.ox-app-bar-sections) {
    order: 99;
    flex: 1 0 100%;
    box-sizing: border-box;
    height: dt('oxappbar.tabs.rowHeight');
    margin: 0 calc(-1 * dt('oxappbar.root.padding'));
    padding: 0 dt('oxappbar.root.padding');
    border-top: 1px solid dt('oxappbar.root.borderColor');
  }
  .ox-app-bar-stacked.ox-app-bar-phone .ox-app-bar-tabs:not(.ox-app-bar-sections) {
    margin: 0 calc(-1 * dt('oxappbar.root.phonePadding'));
    padding: 0 dt('oxappbar.root.phonePadding');
  }
  .ox-app-bar-stacked .ox-app-bar-page:has(.ox-app-bar-sections) .ox-app-bar-title { flex: none; }
  .ox-app-bar-stacked .ox-app-bar-sections { flex: 1 1 0; min-height: dt('oxappbar.root.height'); border-right: 0; }

  /* A phone's one row: the tabs take the title's room (the active one says where you are); the title stays for screen readers. */
  .ox-app-bar-phone:not(.ox-app-bar-stacked) .ox-app-bar-page { gap: 0.5rem; }
  .ox-app-bar-phone .ox-app-bar-page:has(.ox-app-bar-sections-menu) .ox-app-bar-title,
  .ox-app-bar-phone:not(.ox-app-bar-stacked) .ox-app-bar-page:has(.ox-app-bar-tabs:not(.ox-app-bar-sections)) .ox-app-bar-title {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .ox-app-bar-phone:not(.ox-app-bar-stacked) .ox-app-bar-tabs { flex: 1 1 0; gap: 1rem; }
  .ox-app-bar-phone .ox-app-bar-sections { display: none; }
  .ox-app-bar-phone .ox-app-bar-sections-menu { display: inline-flex; flex: none; max-width: 40%; padding-right: 0.5rem; border-right: 1px solid dt('oxappbar.root.borderColor'); }
  /* No tabs after it: the whole name fits, and there is nothing to set it apart from. */
  .ox-app-bar-phone .ox-app-bar-page:not(:has(.ox-app-bar-tabs:not(.ox-app-bar-sections))) .ox-app-bar-sections-menu { flex: 0 1 auto; min-width: 0; max-width: none; border-right: 0; }
  .ox-app-bar-sections-menu .p-button { max-width: 100%; min-width: 0; }
  .ox-app-bar-sections-menu .p-button-label { overflow: hidden; color: dt('oxappbar.root.color'); font-weight: 650; text-overflow: ellipsis; white-space: nowrap; }

  /* A short note (a clock, a source): the first to go when the bar gets tight. */
  .ox-app-bar-note { color: dt('oxappbar.root.mutedColor'); font-size: 0.75rem; white-space: nowrap; }
  @media (max-width: 80rem) { .ox-app-bar-note { display: none; } }

  .ox-app-bar-button {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    width: dt('oxappbar.button.size');
    height: dt('oxappbar.button.size');
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: dt('oxappbar.root.mutedColor');
    font-size: dt('oxappbar.button.fontSize');
    cursor: pointer;
  }
  .ox-app-bar-button:hover,
  .ox-app-bar-button-active { background: dt('oxappbar.button.hoverBackground'); color: dt('oxappbar.button.hoverColor'); }
  .ox-app-bar-button:focus-visible,
  .ox-app-bar-menu:focus-visible { outline: 2px solid dt('oxappbar.root.focusRingColor'); outline-offset: 1px; }
  .ox-app-bar-button-badge {
    position: absolute;
    top: 0.25rem;
    left: calc(50% + 0.0625rem);
    display: grid;
    place-items: center;
    box-sizing: border-box;
    min-width: 0.9375rem;
    height: 0.9375rem;
    padding: 0 0.1875rem;
    border-radius: 999px;
    background: dt('oxappbar.badge.background');
    box-shadow: 0 0 0 2px dt('oxappbar.root.background');
    color: dt('oxappbar.badge.color');
    font-size: dt('oxappbar.badge.fontSize');
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }
`;

const classes = {
  root: ({ instance }: { instance: { onPhone(): boolean; twoRows(): boolean } }) => [
    'ox-app-bar p-component',
    { 'ox-app-bar-phone': instance.onPhone(), 'ox-app-bar-stacked': instance.twoRows() },
  ],
  menu: 'ox-app-bar-menu',
  page: 'ox-app-bar-page',
  end: 'ox-app-bar-end',
  button: ({ instance }: { instance: { active(): boolean } }) => ['ox-app-bar-button', { 'ox-app-bar-button-active': instance.active() }],
  buttonBadge: 'ox-app-bar-button-badge',
};

@Injectable()
export class AppBarStyle extends OxStyle {
  override name = 'oxappbar';
  override tokens = appBarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum AppBarClasses {
  root = 'ox-app-bar',
  menu = 'ox-app-bar-menu',
  page = 'ox-app-bar-page',
  title = 'ox-app-bar-title',
  tabs = 'ox-app-bar-tabs',
  sections = 'ox-app-bar-sections',
  actions = 'ox-app-bar-actions',
  note = 'ox-app-bar-note',
  end = 'ox-app-bar-end',
  button = 'ox-app-bar-button',
  buttonBadge = 'ox-app-bar-button-badge',
}
