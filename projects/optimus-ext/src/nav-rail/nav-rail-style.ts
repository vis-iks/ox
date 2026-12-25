import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { navRailTokens } from './nav-rail-tokens';

/** The CSS of `ox-nav-rail` and `oxNavItem`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  @property --ox-nav-fade-start { syntax: '<length>'; inherits: false; initial-value: 0px; }
  @property --ox-nav-fade-end { syntax: '<length>'; inherits: false; initial-value: 0px; }
  @keyframes ox-nav-rail-fade {
    0% { --ox-nav-fade-start: 0px; --ox-nav-fade-end: 1.25rem; }
    8%, 92% { --ox-nav-fade-start: 1.25rem; --ox-nav-fade-end: 1.25rem; }
    100% { --ox-nav-fade-start: 1.25rem; --ox-nav-fade-end: 0px; }
  }
  .ox-nav-rail {
    position: sticky;
    top: 0;
    display: flex;
    flex: none;
    flex-direction: column;
    align-self: flex-start;
    box-sizing: border-box;
    width: dt('oxnavrail.root.width');
    height: var(--ox-app-height, 100dvh);
    overflow: hidden;
    border-right: 1px solid dt('oxnavrail.root.borderColor');
    background: dt('oxnavrail.root.background');
    transition: width dt('oxnavrail.root.duration') ease, opacity 0.35s ease;
  }
  .ox-nav-rail-compact { width: dt('oxnavrail.root.compactWidth'); }
  .ox-nav-rail-brand {
    display: flex;
    flex: none;
    align-items: center;
    gap: dt('oxnavrail.brand.gap');
    box-sizing: border-box;
    height: dt('oxnavrail.brand.height');
    padding: dt('oxnavrail.brand.padding');
    border-bottom: 1px solid dt('oxnavrail.root.borderColor');
    color: inherit;
    font-size: dt('oxnavrail.brand.fontSize');
    font-weight: dt('oxnavrail.brand.fontWeight');
    text-decoration: none;
    white-space: nowrap;
  }
  .ox-nav-rail-list {
    display: flex;
    flex: 0 1 auto;
    flex-direction: column;
    gap: dt('oxnavrail.list.gap');
    min-height: 0;
    padding: dt('oxnavrail.list.padding');
    overflow-y: auto;
  }
  /* A short window hides the last links: the edge fades while the list goes on (scroll-driven; without support nothing fades). */
  @supports (animation-timeline: scroll()) {
    .ox-nav-rail-list {
      mask-image: linear-gradient(to bottom, transparent, #000 var(--ox-nav-fade-start), #000 calc(100% - var(--ox-nav-fade-end)), transparent);
      animation: ox-nav-rail-fade linear both;
      animation-timeline: scroll(self block);
    }
  }
  .ox-nav-rail-foot { flex: none; min-width: 0; margin-top: auto; padding: dt('oxnavrail.foot.padding'); }
  .ox-nav-rail-foot:not(:has(*)) { padding: 0; }
  .ox-nav-rail-toggle {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    margin: 0 0.75rem 0.75rem;
    padding: 0.55rem 0.75rem;
    border: 0;
    border-top: 1px solid dt('oxnavrail.root.borderColor');
    border-radius: dt('oxnavrail.item.borderRadius');
    background: transparent;
    color: dt('oxnavrail.item.color');
    font-size: 0.85rem;
    cursor: pointer;
  }
  /* The icon font sets 1rem on the icon itself. */
  .ox-nav-rail-toggle > .pi { font-size: inherit; }
  .ox-nav-rail-toggle:hover { background: dt('oxnavrail.item.hoverBackground'); }
  .ox-nav-item {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    gap: dt('oxnavrail.item.gap');
    padding: dt('oxnavrail.item.padding');
    border: 0;
    border-radius: dt('oxnavrail.item.borderRadius');
    background: none;
    color: dt('oxnavrail.item.color');
    font: inherit;
    font-size: dt('oxnavrail.item.fontSize');
    font-weight: dt('oxnavrail.item.fontWeight');
    text-align: left;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
  }
  .ox-nav-item:hover { background: dt('oxnavrail.item.hoverBackground'); color: dt('oxnavrail.item.hoverColor'); }
  .ox-nav-item-active,
  .ox-nav-item-active:hover {
    background: dt('oxnavrail.item.activeBackground');
    color: dt('oxnavrail.item.activeColor');
    font-weight: dt('oxnavrail.item.activeFontWeight');
  }
  .ox-nav-item:focus-visible,
  .ox-nav-rail-toggle:focus-visible { outline: 2px solid dt('oxnavrail.root.focusRingColor'); outline-offset: -2px; }
  .ox-nav-item-icon { flex: none; width: 1.25rem; font-size: dt('oxnavrail.item.iconSize'); text-align: center; }
  .ox-nav-item-badge {
    min-width: 1.25rem;
    margin-left: auto;
    padding: 0 0.3rem;
    border-radius: 999px;
    background: color-mix(in srgb, dt('oxnavrail.badge.background') dt('oxnavrail.badge.mix'), transparent);
    color: dt('oxnavrail.badge.color');
    font-size: dt('oxnavrail.badge.fontSize');
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.125rem;
    text-align: center;
  }
  .ox-nav-item-active .ox-nav-item-badge { background: color-mix(in srgb, currentColor dt('oxnavrail.badge.mix'), transparent); color: inherit; }
  /* Icons only: the words leave the picture but stay the link's name, and a count sits on the icon's corner. */
  .ox-nav-rail-compact :is(.ox-nav-item-label, .ox-nav-rail-hide),
  .ox-nav-item-spoken {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .ox-nav-rail-compact .ox-nav-rail-foot { display: none; }
  .ox-nav-rail-compact .ox-nav-rail-toggle { margin-top: auto; }
  .ox-nav-rail-compact .ox-nav-item-badge {
    position: absolute;
    top: 0.15rem;
    left: 1.9rem;
    min-width: 0.95rem;
    padding: 0 0.2rem;
    background: dt('oxnavrail.badge.background');
    color: dt('oxnavrail.badge.compactColor');
    font-size: 0.5625rem;
    line-height: 0.95rem;
  }
  /* A phone: a drawer over the page. */
  .ox-nav-rail-drawer {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: dt('oxnavrail.root.drawerZIndex');
    width: min(dt('oxnavrail.root.width'), 85vw);
    visibility: hidden;
    transform: translateX(-100%);
    transition: transform dt('oxnavrail.root.duration') ease, visibility 0s dt('oxnavrail.root.duration');
  }
  .ox-nav-rail-open {
    visibility: visible;
    transform: none;
    box-shadow: dt('oxnavrail.root.drawerShadow');
    transition: transform dt('oxnavrail.root.duration') ease;
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-nav-rail { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { compact(): boolean; drawer(): boolean; shown(): boolean } }) => [
    'ox-nav-rail p-component',
    { 'ox-nav-rail-compact': instance.compact(), 'ox-nav-rail-drawer': instance.drawer(), 'ox-nav-rail-open': instance.drawer() && instance.shown() },
  ],
  list: 'ox-nav-rail-list',
  foot: 'ox-nav-rail-foot',
  toggle: 'ox-nav-rail-toggle',
  item: ({ instance }: { instance: { active(): boolean } }) => ['ox-nav-item', { 'ox-nav-item-active': instance.active() }],
  itemIcon: 'ox-nav-item-icon',
  itemLabel: 'ox-nav-item-label',
  itemBadge: 'ox-nav-item-badge',
  itemSpoken: 'ox-nav-item-spoken',
};

@Injectable()
export class NavRailStyle extends OxStyle {
  override name = 'oxnavrail';
  override tokens = navRailTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum NavRailClasses {
  root = 'ox-nav-rail',
  brand = 'ox-nav-rail-brand',
  list = 'ox-nav-rail-list',
  foot = 'ox-nav-rail-foot',
  toggle = 'ox-nav-rail-toggle',
  item = 'ox-nav-item',
  itemIcon = 'ox-nav-item-icon',
  itemLabel = 'ox-nav-item-label',
  itemBadge = 'ox-nav-item-badge',
}
