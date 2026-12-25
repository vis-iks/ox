import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { bookingCardTokens } from './booking-card-tokens';

/** The CSS of `ox-booking-card`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-booking-card {
    display: block;
    box-sizing: border-box;
    min-width: 0;
    border: 1px solid dt('oxbookingcard.border.color');
    border-radius: dt('oxbookingcard.border.radius');
    background: dt('oxbookingcard.background');
    color: dt('oxbookingcard.color');
    container-type: inline-size;
  }
  .ox-booking-card-head { display: flex; align-items: center; gap: dt('oxbookingcard.head.gap'); padding: dt('oxbookingcard.head.padding'); }
  .ox-booking-card-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: dt('oxbookingcard.icon.size');
    height: dt('oxbookingcard.icon.size');
    border-radius: dt('oxbookingcard.icon.border.radius');
    background: dt('oxbookingcard.icon.background');
    color: dt('oxbookingcard.icon.color');
  }
  .ox-booking-card-icon svg { width: 1.125rem; height: 1.125rem; }
  .ox-booking-card-names { flex: 1; min-width: 0; }
  .ox-booking-card-title { display: block; margin: 0; padding: 0; border: 0; border-radius: dt('oxbookingcard.border.radius'); background: none; color: inherit; font: inherit; font-weight: dt('oxbookingcard.title.font.weight'); line-height: 1.4; text-align: start; overflow-wrap: anywhere; outline-color: transparent; }
  button.ox-booking-card-title { cursor: pointer; }
  button.ox-booking-card-title:hover { color: dt('oxbookingcard.title.hover.color'); text-decoration: underline; text-underline-offset: 0.2em; }
  button.ox-booking-card-title:focus-visible {
    box-shadow: dt('oxbookingcard.title.focus.ring.shadow');
    outline: dt('oxbookingcard.title.focus.ring.width') dt('oxbookingcard.title.focus.ring.style') dt('oxbookingcard.title.focus.ring.color');
    outline-offset: dt('oxbookingcard.title.focus.ring.offset');
  }
  .ox-booking-card-by { display: block; color: dt('oxbookingcard.by.color'); font-size: dt('oxbookingcard.by.font.size'); overflow-wrap: anywhere; }
  .ox-booking-card-state { flex: none; }
  .ox-booking-card-body { display: flex; align-items: flex-start; gap: dt('oxbookingcard.body.gap'); padding: dt('oxbookingcard.body.padding'); }
  .ox-booking-card-end { display: grid; flex: 1 1 0; gap: 0.125rem; min-width: 0; }
  .ox-booking-card-end-last:not(:first-child) { justify-items: end; text-align: end; }
  .ox-booking-card-label, .ox-booking-card-detail { color: dt('oxbookingcard.detail.color'); font-size: dt('oxbookingcard.detail.font.size'); overflow-wrap: anywhere; }
  .ox-booking-card-main { font-size: dt('oxbookingcard.main.font.size'); font-weight: dt('oxbookingcard.main.font.weight'); line-height: 1.3; font-variant-numeric: tabular-nums; }
  .ox-booking-card-main sup { margin-inline-start: 0.125rem; color: dt('oxbookingcard.detail.color'); font-size: 0.75rem; font-weight: 500; line-height: 0; }
  .ox-booking-card-place { overflow-wrap: anywhere; }
  .ox-booking-card-place strong { font-weight: dt('oxbookingcard.main.font.weight'); }
  /* A line from end to end, a ring where it begins and a dot where it arrives, as a timeline has them. */
  .ox-booking-card-way { display: grid; flex: 0 1 7rem; justify-items: center; gap: 0.25rem; min-width: dt('oxbookingcard.way.min.width'); padding-top: 0.75rem; color: dt('oxbookingcard.way.text.color'); font-size: dt('oxbookingcard.way.font.size'); text-align: center; }
  .ox-booking-card-line { position: relative; width: 100%; height: 0; border-top: dt('oxbookingcard.way.width') solid dt('oxbookingcard.way.color'); }
  .ox-booking-card-line::before, .ox-booking-card-line::after { position: absolute; top: calc(-0.25rem - dt('oxbookingcard.way.width') / 2); box-sizing: border-box; width: 0.5rem; height: 0.5rem; border: dt('oxbookingcard.way.width') solid dt('oxbookingcard.way.color'); border-radius: 50%; background: dt('oxbookingcard.background'); content: ''; }
  .ox-booking-card-line::before { inset-inline-start: 0; }
  .ox-booking-card-line::after { inset-inline-end: 0; background: dt('oxbookingcard.way.color'); }
  .ox-booking-card-notice { display: flex; align-items: center; gap: 0.5rem; margin: 0; padding: 0 1rem 0.875rem; color: dt('oxbookingcard.notice.color'); font-size: dt('oxbookingcard.detail.font.size'); }
  .ox-booking-card-notice svg { flex: none; width: 0.875rem; height: 0.875rem; }
  .ox-booking-card-foot { display: flex; flex-wrap: wrap; align-items: flex-end; gap: dt('oxbookingcard.foot.gap'); padding: dt('oxbookingcard.foot.padding'); border-top: 1px dashed dt('oxbookingcard.foot.border.color'); }
  .ox-booking-card-facts { display: contents; margin: 0; }
  .ox-booking-card-fact { min-width: 0; }
  .ox-booking-card-fact dt { color: dt('oxbookingcard.foot.label.color'); font-size: dt('oxbookingcard.foot.label.font.size'); }
  .ox-booking-card-fact dd { margin: 0; font-size: dt('oxbookingcard.foot.value.font.size'); font-weight: 500; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
  .ox-booking-card-code { display: inline-flex; align-items: center; gap: 0.25rem; margin-block: -0.25rem; }
  .ox-booking-card-code .p-button.p-button-icon-only { width: 1.75rem; height: 1.75rem; padding: 0; }
  .ox-booking-card-price { margin-inline-start: auto; }
  .ox-booking-card-files { display: flex; flex-basis: 100%; flex-wrap: wrap; gap: 0.25rem 1rem; margin: 0; padding: 0; list-style: none; font-size: dt('oxbookingcard.foot.value.font.size'); }
  .ox-booking-card-files a { color: inherit; text-underline-offset: 0.2em; overflow-wrap: anywhere; }
  .ox-booking-card-files a:hover { color: dt('oxbookingcard.title.hover.color'); }
  .ox-booking-card-cancelled :is(.ox-booking-card-title, .ox-booking-card-main) { color: dt('oxbookingcard.cancelled.color'); text-decoration: line-through; }
  @container (max-width: 22rem) {
    .ox-booking-card-way { flex-basis: 3.5rem; min-width: 3.5rem; }
    .ox-booking-card-body { gap: 0.5rem; }
    .ox-booking-card-main { font-size: 1.125rem; }
    .ox-booking-card-price { margin-inline-start: 0; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { booking(): { readonly state?: string } } }) => ['ox-booking-card p-component', { 'ox-booking-card-cancelled': instance.booking().state === 'cancelled' }],
  head: 'ox-booking-card-head',
  icon: 'ox-booking-card-icon',
  names: 'ox-booking-card-names',
  title: 'ox-booking-card-title',
  by: 'ox-booking-card-by',
  state: 'ox-booking-card-state',
  body: 'ox-booking-card-body',
  end: ({ last }: { last?: boolean }) => ['ox-booking-card-end', { 'ox-booking-card-end-last': last }],
  label: 'ox-booking-card-label',
  main: 'ox-booking-card-main',
  place: 'ox-booking-card-place',
  detail: 'ox-booking-card-detail',
  way: 'ox-booking-card-way',
  line: 'ox-booking-card-line',
  notice: 'ox-booking-card-notice',
  foot: 'ox-booking-card-foot',
  facts: 'ox-booking-card-facts',
  fact: 'ox-booking-card-fact',
  code: 'ox-booking-card-code',
  price: 'ox-booking-card-price',
  files: 'ox-booking-card-files',
};

@Injectable()
export class BookingCardStyle extends OxStyle {
  override name = 'oxbookingcard';
  override tokens = bookingCardTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum BookingCardClasses {
  root = 'ox-booking-card',
  head = 'ox-booking-card-head',
  icon = 'ox-booking-card-icon',
  names = 'ox-booking-card-names',
  title = 'ox-booking-card-title',
  by = 'ox-booking-card-by',
  state = 'ox-booking-card-state',
  body = 'ox-booking-card-body',
  end = 'ox-booking-card-end',
  label = 'ox-booking-card-label',
  main = 'ox-booking-card-main',
  place = 'ox-booking-card-place',
  detail = 'ox-booking-card-detail',
  way = 'ox-booking-card-way',
  line = 'ox-booking-card-line',
  notice = 'ox-booking-card-notice',
  foot = 'ox-booking-card-foot',
  facts = 'ox-booking-card-facts',
  fact = 'ox-booking-card-fact',
  code = 'ox-booking-card-code',
  price = 'ox-booking-card-price',
  files = 'ox-booking-card-files',
}
