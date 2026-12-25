import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import type { Fact } from './model';

/** Remembers the last few errors of the page: the first thing somebody asks who has to solve a problem. */
@Injectable()
export class ErrorLog {
  readonly errors = signal<readonly string[]>([]);

  constructor() {
    const add = (what: unknown) => this.errors.update((all) => [...all, `${new Date().toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', hour12: false })} ${what instanceof Error ? `${what.name}: ${what.message}` : String(what)}`.slice(0, 300)].slice(-5));
    const failed = (event: ErrorEvent) => add(event.error ?? event.message);
    const refused = (event: PromiseRejectionEvent) => add(event.reason);
    const { error } = console;
    console.error = (...all: unknown[]) => {
      add(all.find((own) => own instanceof Error) ?? all.map(String).join(' '));
      error.apply(console, all);
    };
    const own = console.error;
    window.addEventListener('error', failed);
    window.addEventListener('unhandledrejection', refused);
    inject(DestroyRef).onDestroy(() => {
      if (console.error === own) console.error = error;
      window.removeEventListener('error', failed);
      window.removeEventListener('unhandledrejection', refused);
    });
  }
}

/** `Firefox 145 on Linux`. */
export function browserOf(agent: string): string {
  const [, name, version] = agent.match(/(Edg|OPR|Firefox|Chrome|CriOS|FxiOS|Version)\/(\d+)/g)?.map((own) => own.match(/(\w+)\/(\d+)/)!).sort((a, b) => ORDER.indexOf(a[1]) - ORDER.indexOf(b[1]))[0] ?? [];
  const system = SYSTEMS.find(([word]) => agent.includes(word))?.[1];
  return [name ? `${NAMES[name] ?? name} ${version}` : 'Another browser', system && `on ${system}`].filter(Boolean).join(' ');
}
const ORDER = ['Edg', 'OPR', 'Firefox', 'FxiOS', 'CriOS', 'Chrome', 'Version'];
const NAMES: Readonly<Record<string, string>> = { Edg: 'Edge', OPR: 'Opera', FxiOS: 'Firefox', CriOS: 'Chrome', Version: 'Safari' };
const SYSTEMS: readonly (readonly [string, string])[] = [['iPhone', 'iOS'], ['iPad', 'iPadOS'], ['Android', 'Android'], ['Windows', 'Windows'], ['Mac OS X', 'macOS'], ['CrOS', 'ChromeOS'], ['Linux', 'Linux']];

/** What goes along with a report. `more` is what only your app knows: who is signed in, which version it is. */
export function factsOf(page: string, more: Readonly<Record<string, string>>, errors: readonly string[]): readonly Fact[] {
  return [
    { id: 'page', name: 'Page', value: page },
    ...Object.entries(more).map(([name, value]) => ({ id: `more-${name}`, name, value })),
    { id: 'browser', name: 'Browser', value: browserOf(navigator.userAgent) },
    { id: 'screen', name: 'Window', value: `${window.innerWidth} × ${window.innerHeight}${window.devicePixelRatio > 1 ? `, ${Math.round(window.devicePixelRatio * 10) / 10}× sharp` : ''}` },
    { id: 'place', name: 'Language and time', value: `${navigator.language}, ${Intl.DateTimeFormat().resolvedOptions().timeZone}` },
    ...(errors.length ? [{ id: 'errors', name: 'Last errors', value: `${errors.length}`, lines: errors }] : []),
  ];
}
