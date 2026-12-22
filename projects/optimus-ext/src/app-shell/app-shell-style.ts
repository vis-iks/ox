import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { appShellTokens } from './app-shell-tokens';

/** The CSS of `ox-app-shell`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-app-shell { display: flex; min-height: var(--ox-app-height, 100dvh); background: dt('oxappshell.root.background'); }
  .ox-app-shell-body { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; }
  /* A page that fills the window: the bar on top, the page in the rest. */
  .ox-app-shell-bleed > .ox-app-shell-body { height: var(--ox-app-height, 100dvh); }
  .ox-app-shell-content {
    position: relative;
    flex: 1 1 auto;
    box-sizing: border-box;
    width: 100%;
    max-width: dt('oxappshell.content.maxWidth');
    min-width: 0;
    margin: 0 auto;
    padding: dt('oxappshell.content.padding');
  }
  .ox-app-shell-phone .ox-app-shell-content { padding: dt('oxappshell.content.phonePadding'); }
  .ox-app-shell-wide .ox-app-shell-content { max-width: none; }
  .ox-app-shell-bleed .ox-app-shell-content {
    display: flex;
    flex-direction: column;
    max-width: none;
    min-height: 0;
    padding: 0;
    overflow: hidden;
  }
  /* No weight of its own, so anything you put beside the page can say otherwise. */
  :where(.ox-app-shell-bleed .ox-app-shell-content > :not(router-outlet)) { flex: 1 1 auto; min-height: 0; }
  .ox-app-shell-backdrop { position: fixed; inset: 0; z-index: dt('oxappshell.backdrop.zIndex'); background: dt('oxappshell.backdrop.background'); }
  .ox-app-shell > [oxAppShellNav],
  .ox-app-shell-body > [oxAppShellBar] { transition: opacity dt('oxappshell.quiet.duration') ease; }
  .ox-app-shell-quiet > [oxAppShellNav],
  .ox-app-shell-quiet > .ox-app-shell-body > [oxAppShellBar] { opacity: 0; }
  .ox-app-shell-none > [oxAppShellNav],
  .ox-app-shell-none > .ox-app-shell-body > [oxAppShellBar] { display: none; }
  @media (prefers-reduced-motion: reduce) {
    .ox-app-shell > [oxAppShellNav],
    .ox-app-shell-body > [oxAppShellBar] { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { chrome(): string; content(): string; phone(): boolean } }) => [
    'ox-app-shell p-component',
    {
      'ox-app-shell-phone': instance.phone(),
      'ox-app-shell-quiet': instance.chrome() === 'quiet',
      'ox-app-shell-none': instance.chrome() === 'none',
      'ox-app-shell-wide': instance.content() === 'wide',
      'ox-app-shell-bleed': instance.content() === 'bleed',
    },
  ],
  backdrop: 'ox-app-shell-backdrop',
  body: 'ox-app-shell-body',
  content: 'ox-app-shell-content',
};

@Injectable()
export class AppShellStyle extends OxStyle {
  override name = 'oxappshell';
  override tokens = appShellTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum AppShellClasses {
  root = 'ox-app-shell',
  backdrop = 'ox-app-shell-backdrop',
  body = 'ox-app-shell-body',
  content = 'ox-app-shell-content',
}
