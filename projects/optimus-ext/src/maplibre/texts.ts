import { type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { Optimus } from '@openng/optimus-ui/config';
import { readMapTexts } from 'optimus-ext/geo';
import { map } from 'rxjs';

/** `readMapTexts` as a signal that follows the language: call it in a field initialiser of a component that extends `BaseComponent`. */
export function injectTexts<K extends string>(
  config: Optimus,
  keys: Readonly<Record<K, string>>,
  defaults: Readonly<Record<K, string>>,
  spoken: readonly K[] = [],
): Signal<Readonly<Record<K, string>>> {
  const read = (): Readonly<Record<K, string>> => readMapTexts(config.translation, keys, defaults, spoken);
  return toSignal(config.translationObserver.pipe(map(read)), { initialValue: read() });
}
