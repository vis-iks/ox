import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { lightboxTokens } from './lightbox-tokens';

/** The CSS of `ox-lightbox`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-lightbox-host { display: contents; }
  .ox-lightbox {
    position: fixed;
    inset: 0;
    z-index: dt('oxlightbox.root.zIndex');
    display: flex;
    flex-direction: column;
    background: dt('oxlightbox.root.background');
    color: dt('oxlightbox.root.color');
    color-scheme: dark;
    font-size: dt('oxlightbox.root.fontSize');
  }
  .ox-lightbox:focus { outline: none; }
  .ox-lightbox-idle { cursor: none; }
  .ox-lightbox-bar {
    position: absolute;
    inset: 0 0 auto;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: dt('oxlightbox.bar.gap');
    min-height: dt('oxlightbox.bar.minHeight');
    padding: dt('oxlightbox.bar.padding');
    background: linear-gradient(dt('oxlightbox.bar.shade'), transparent);
    transition: opacity 200ms;
  }
  /* The chrome fades while the pointer rests; anything focused inside it keeps it. */
  .ox-lightbox-idle .ox-lightbox-bar:not(:focus-within),
  .ox-lightbox-idle .ox-lightbox-nav:not(:focus-within),
  .ox-lightbox-idle:not(:has(.ox-lightbox-bar:focus-within)) .ox-lightbox-actions:not(:focus-within) { opacity: 0; pointer-events: none; }
  .ox-lightbox .ox-lightbox-button.p-button {
    flex: none;
    width: dt('oxlightbox.button.size');
    height: dt('oxlightbox.button.size');
    min-height: dt('oxlightbox.button.size');
    color: dt('oxlightbox.button.color');
  }
  .ox-lightbox .ox-lightbox-button.p-button:not(:disabled):hover { background: dt('oxlightbox.button.hoverBackground'); color: dt('oxlightbox.button.color'); }
  /* The app's own quiet buttons in the bar lie on the same dark ground. */
  .ox-lightbox .ox-lightbox-actions .p-button-text.p-button-secondary { color: dt('oxlightbox.button.color'); }
  .ox-lightbox .ox-lightbox-actions .p-button-text.p-button-secondary:not(:disabled):hover { background: dt('oxlightbox.button.hoverBackground'); color: dt('oxlightbox.button.color'); }
  .ox-lightbox .ox-lightbox-button.p-button:focus-visible { outline: 2px solid dt('oxlightbox.button.focusRingColor'); outline-offset: 1px; }
  .ox-lightbox .ox-lightbox-button-active.p-button { background: dt('oxlightbox.button.activeBackground'); color: dt('oxlightbox.button.activeColor'); }
  .ox-lightbox-title { min-width: 0; margin-left: 0.25rem; overflow: hidden; font-weight: dt('oxlightbox.title.fontWeight'); text-overflow: ellipsis; white-space: nowrap; }
  .ox-lightbox-counter,
  .ox-lightbox-zoom { color: dt('oxlightbox.muted.color'); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ox-lightbox-zoom { min-width: 3rem; text-align: right; }
  .ox-lightbox-spacer { flex: 1; }
  .ox-lightbox-actions { display: flex; align-items: center; gap: dt('oxlightbox.bar.gap'); transition: opacity 200ms; }
  .ox-lightbox-actions:empty { display: none; }
  .ox-lightbox-body { position: relative; display: flex; flex: 1; min-height: 0; }
  .ox-lightbox-stage,
  .ox-lightbox-player { position: relative; flex: 1; min-width: 0; padding: dt('oxlightbox.stage.padding'); overflow: hidden; }
  .ox-lightbox-stage { display: flex; align-items: center; justify-content: center; container-type: size; touch-action: none; }
  .ox-lightbox-zoomed { cursor: grab; }
  .ox-lightbox-frame {
    width: min(100cqw - 7rem, (100cqh - 4.5rem) * var(--ox-lightbox-ratio, 1));
    aspect-ratio: var(--ox-lightbox-ratio, 1);
    transform-origin: center;
    transition: transform 140ms ease-out;
    will-change: transform;
  }
  .ox-lightbox-moving { transition: none; }
  .ox-lightbox-pictures { position: relative; display: block; width: 100%; height: 100%; }
  .ox-lightbox-photo {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    user-select: none;
    opacity: 0;
    transition: opacity 160ms;
  }
  .ox-lightbox-photo-thumb,
  .ox-lightbox-photo-loaded { opacity: 1; }
  .ox-lightbox-nav { position: absolute; top: 50%; z-index: 2; transform: translateY(-50%); transition: opacity 200ms; }
  .ox-lightbox-prev { left: 0.5rem; }
  .ox-lightbox-next { right: 0.5rem; }
  .ox-lightbox-with-panel .ox-lightbox-next { right: calc(dt('oxlightbox.panel.width') + 0.5rem); }
  /* The info panel takes the right edge from top to bottom; the bar (and its actions) stops at it. */
  .ox-lightbox-with-panel .ox-lightbox-bar { right: dt('oxlightbox.panel.width'); }
  .ox-lightbox-panel {
    z-index: 3;
    box-sizing: border-box;
    width: dt('oxlightbox.panel.width');
    padding: dt('oxlightbox.panel.padding');
    overflow: auto;
    border-left: 1px solid dt('oxlightbox.panel.borderColor');
    background: dt('oxlightbox.panel.background');
  }
  .ox-lightbox-info { display: grid; grid-template-columns: auto 1fr; gap: 0.25rem 0.75rem; margin: 0; }
  .ox-lightbox-info dt { color: dt('oxlightbox.muted.color'); }
  .ox-lightbox-info dd { margin: 0; }
  .ox-lightbox-caption { margin: 0.5rem 0 0; }
  .ox-lightbox-keys { margin: 1rem 0 0; color: dt('oxlightbox.muted.color'); font-size: 0.75rem; }
  @media (prefers-reduced-motion: reduce) {
    .ox-lightbox-frame,
    .ox-lightbox-photo,
    .ox-lightbox-bar,
    .ox-lightbox-nav,
    .ox-lightbox-actions { transition: none; }
  }

  /* A phone: the picture edge to edge, the actions in a bar at the bottom, the info panel a sheet over the lower part. */
  .ox-lightbox-phone .ox-lightbox-stage,
  .ox-lightbox-phone .ox-lightbox-player { padding: dt('oxlightbox.stage.phonePadding'); }
  .ox-lightbox-phone .ox-lightbox-frame { width: min(100cqw, (100cqh - 6.75rem) * var(--ox-lightbox-ratio, 1)); }
  .ox-lightbox-phone .ox-lightbox-actions {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    justify-content: space-around;
    padding: 0.375rem 0.5rem calc(0.375rem + env(safe-area-inset-bottom));
    background: linear-gradient(transparent, dt('oxlightbox.bar.shade'));
  }
  .ox-lightbox-phone .ox-lightbox-counter,
  .ox-lightbox-phone .ox-lightbox-zoom,
  .ox-lightbox-phone .ox-lightbox-wide,
  .ox-lightbox-phone .ox-lightbox-nav,
  .ox-lightbox-phone .ox-lightbox-keys { display: none; }
  .ox-lightbox-phone.ox-lightbox-with-panel .ox-lightbox-bar { right: 0; }
  .ox-lightbox-phone .ox-lightbox-panel {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    width: auto;
    max-height: 55%;
    padding-top: 1rem;
    border-top: 1px solid dt('oxlightbox.panel.borderColor');
    border-left: 0;
    border-radius: dt('oxlightbox.panel.borderRadius') dt('oxlightbox.panel.borderRadius') 0 0;
  }
`;

const classes = {
  host: 'ox-lightbox-host',
  root: 'ox-lightbox p-component',
  bar: 'ox-lightbox-bar',
  button: ({ active, wide }: { active?: boolean; wide?: boolean }) => ['ox-lightbox-button', { 'ox-lightbox-button-active': active, 'ox-lightbox-wide': wide }],
  title: 'ox-lightbox-title',
  counter: 'ox-lightbox-counter',
  zoom: 'ox-lightbox-zoom',
  spacer: 'ox-lightbox-spacer',
  actions: 'ox-lightbox-actions',
  body: 'ox-lightbox-body',
  player: 'ox-lightbox-player',
  stage: ({ zoomed }: { zoomed: boolean }) => ['ox-lightbox-stage', { 'ox-lightbox-zoomed': zoomed }],
  frame: ({ moving }: { moving: boolean }) => ['ox-lightbox-frame', { 'ox-lightbox-moving': moving }],
  pictures: 'ox-lightbox-pictures',
  photo: ({ thumb, loaded }: { thumb?: boolean; loaded?: boolean }) => ['ox-lightbox-photo', { 'ox-lightbox-photo-thumb': thumb, 'ox-lightbox-photo-loaded': loaded }],
  nav: ({ side }: { side: string }) => ['ox-lightbox-nav', `ox-lightbox-${side}`],
  panel: 'ox-lightbox-panel',
  info: 'ox-lightbox-info',
  caption: 'ox-lightbox-caption',
  keys: 'ox-lightbox-keys',
};

@Injectable()
export class LightboxStyle extends OxStyle {
  override name = 'oxlightbox';
  override tokens = lightboxTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum LightboxClasses {
  host = 'ox-lightbox-host',
  root = 'ox-lightbox',
  bar = 'ox-lightbox-bar',
  button = 'ox-lightbox-button',
  title = 'ox-lightbox-title',
  counter = 'ox-lightbox-counter',
  zoom = 'ox-lightbox-zoom',
  spacer = 'ox-lightbox-spacer',
  actions = 'ox-lightbox-actions',
  body = 'ox-lightbox-body',
  player = 'ox-lightbox-player',
  stage = 'ox-lightbox-stage',
  frame = 'ox-lightbox-frame',
  pictures = 'ox-lightbox-pictures',
  photo = 'ox-lightbox-photo',
  nav = 'ox-lightbox-nav',
  panel = 'ox-lightbox-panel',
  info = 'ox-lightbox-info',
  caption = 'ox-lightbox-caption',
  keys = 'ox-lightbox-keys',
}
