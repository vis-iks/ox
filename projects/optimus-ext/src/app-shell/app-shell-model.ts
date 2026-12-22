import { DestroyRef, InjectionToken, type Signal, type WritableSignal, effect, inject, signal } from '@angular/core';

/** The default media query of a phone: the app drawer slides over the page, the bar keeps one row. */
export const APP_SHELL_PHONE_QUERY = '(max-width: 40rem)';
/** The default media query of a narrow window: the app drawer shows icons only, the bar's tabs get a row of their own. */
export const APP_SHELL_NARROW_QUERY = '(max-width: 56rem)';

/** How much of the frame shows: all of it, faded out while someone writes, or the page alone. */
export type AppShellChrome = 'full' | 'quiet' | 'none';
/** How wide the page is: a reading column, the whole width, or every pixel under the bar without padding or scroll (a map). */
export type AppShellContent = 'column' | 'wide' | 'bleed';

/** What the frame shares with the parts inside it: `ox-nav-rail` and `ox-app-bar` read and set it. */
export interface AppShellState {
  /** The app drawer shows icons only (a wide window). */
  readonly collapsed: WritableSignal<boolean>;
  /** The app drawer is open over the page (a phone). */
  readonly navOpen: WritableSignal<boolean>;
  readonly phone: Signal<boolean>;
  readonly narrow: Signal<boolean>;
}

/** The frame around a part, when there is one. Provide your own to use the parts in a frame of your own. */
export const APP_SHELL = new InjectionToken<AppShellState>('OX_APP_SHELL');

/** Whether a media query matches, as a signal; the query is a function, so it may read an input. Call it in an injection context. */
export function mediaMatches(query: () => string, initial: string): Signal<boolean> {
  const can = typeof matchMedia !== 'undefined';
  const matches = signal(can && matchMedia(initial).matches);
  effect((onCleanup) => {
    if (!can) return;
    const list = matchMedia(query());
    matches.set(list.matches);
    const change = (event: MediaQueryListEvent): void => matches.set(event.matches);
    list.addEventListener('change', change);
    onCleanup(() => list.removeEventListener('change', change));
  });
  return matches.asReadonly();
}

/** Whether the screen is a phone's or narrow: the frame's answer, or the default queries' without a frame. Call it in an injection context. */
export function injectScreen(): Pick<AppShellState, 'phone' | 'narrow'> {
  const shell = inject(APP_SHELL, { optional: true });
  return shell ?? { phone: mediaMatches(() => APP_SHELL_PHONE_QUERY, APP_SHELL_PHONE_QUERY), narrow: mediaMatches(() => APP_SHELL_NARROW_QUERY, APP_SHELL_NARROW_QUERY) };
}

/** Runs `then` after the browser has drawn the next frame, unless the caller is gone by then. Call it in an injection context. */
export function afterFrame(): (then: () => void) => void {
  let frame = 0;
  inject(DestroyRef).onDestroy(() => cancelAnimationFrame(frame));
  return (then) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(then);
  };
}
