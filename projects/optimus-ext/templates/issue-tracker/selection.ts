import { Injectable, computed, inject, signal } from '@angular/core';
import { Issues } from './issues';

/** The issues you ticked in the backlog or the list, to change them together. */
@Injectable()
export class Selection {
  private readonly issues = inject(Issues);
  private readonly picked = signal<readonly string[]>([]);
  /** In the order of the backlog, and only what still exists. */
  readonly keys = computed(() => this.issues.all().map(({ key }) => key).filter((key) => this.picked().includes(key)));

  has(key: string): boolean {
    return this.picked().includes(key);
  }
  toggle(key: string): void {
    this.picked.update((all) => (all.includes(key) ? all.filter((own) => own !== key) : [...all, key]));
  }
  set(keys: readonly string[]): void {
    this.picked.set(keys);
  }
}
