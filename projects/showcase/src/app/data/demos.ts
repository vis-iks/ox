import type { Type } from '@angular/core';
import { DEMOS } from '../../../../optimus-ext/demos';

/** A component's demos by the section id `ext:docs` gives them: `KpiTrendDemo` of `kpi` is `trend`. */
export async function loadDemos(name: string): Promise<ReadonlyMap<string, Type<unknown>>> {
  const entry = name.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());
  const module = (await DEMOS[name]?.()) ?? {};
  return new Map(
    Object.entries(module)
      .filter(([key]) => key.endsWith('Demo'))
      .map(([key, demo]) => [key.replace(/Demo$/, '').replace(new RegExp(`^${entry}`), '').toLowerCase() || 'basic', demo]),
  );
}
