import { Injectable, inject, signal } from '@angular/core';
import { SOURCES } from './data';
import { Desk, keep } from './desk';
import { howMany } from './metrics';
import type { Source } from './model';

export interface Tested {
  readonly good: boolean;
  readonly text: string;
}
/** What answers at an address. Here three made-up servers do; ask the real one instead. */
export function probe({ kind, address, timeout }: Pick<Source, 'kind' | 'address' | 'timeout'>): Tested {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return { good: false, text: address ? 'This is not an address: begin with https://' : 'There is no address yet' };
  }
  if (!['http:', 'https:'].includes(url.protocol)) return { good: false, text: 'It has to begin with http:// or https://' };
  const own = SOURCES.find((one) => new URL(one.address).host === url.host);
  if (!own) return { good: false, text: `Nobody answers at ${url.host} within ${timeout} s` };
  if (own.kind !== kind) return { good: false, text: `${url.host} answers, but it has ${{ metrics: 'numbers', logs: 'log lines', traces: 'requests' }[own.kind]}` };
  return { good: true, text: { metrics: `Works, with ${howMany} lines to choose from`, logs: 'Works, with lines of 8 services', traces: 'Works, with requests of the last two weeks' }[kind] };
}

/** Where the numbers, the log and the requests come from. */
@Injectable()
export class Sources {
  private readonly desk = inject(Desk);
  readonly all = signal<readonly Source[]>(SOURCES);

  get(id: string): Source | undefined {
    return this.all().find((own) => own.id === id);
  }
  /** Why nothing comes from a source, or `null` when it works. */
  trouble(id: string): string | null {
    const own = this.get(id);
    if (!own) return 'Its data source is gone';
    const { good, text } = probe(own);
    return good ? null : `${own.name}: ${text}`;
  }
  save(source: Source): void {
    this.all.update((all) => {
      const others = source.main ? all.map((own) => (own.kind === source.kind ? { ...own, main: false } : own)) : all;
      return others.some(({ id }) => id === source.id) ? others.map((own) => (own.id === source.id ? source : own)) : [...others, source];
    });
    this.desk.say(`${source.name} is saved`);
  }
  remove(id: string): void {
    const undo = keep(this.all);
    const { name } = this.get(id)!;
    this.all.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable(`${name} is deleted`, undo);
  }
}
