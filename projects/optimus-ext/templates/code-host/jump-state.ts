import { Injectable, signal } from '@angular/core';
import type { Shortcut } from 'optimus-ext/shortcuts';

/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['T'], label: 'Go to a file' },
  { group: 'Everywhere', keys: ['/'], label: 'Search in this list' },
  { group: 'Everywhere', keys: ['C'], label: 'New issue' },
  { group: 'Go to', keys: ['G', 'C'], label: 'Code' },
  { group: 'Go to', keys: ['G', 'I'], label: 'Issues' },
  { group: 'Go to', keys: ['G', 'P'], label: 'Pull requests' },
  { group: 'Go to', keys: ['G', 'R'], label: 'Runs' },
  { group: 'In a list', keys: ['J'], label: 'Next one' },
  { group: 'In a list', keys: ['K'], label: 'The one before' },
  { group: 'In a list', keys: ['X'], label: 'Select it' },
  { group: 'In a file', keys: ['E'], label: 'Edit it' },
  { group: 'In a file', keys: ['B'], label: 'Who wrote it' },
];

/** Whether the search over everything is open, and what it looks through. */
@Injectable()
export class Jump {
  readonly visible = signal(false);
  readonly scope = signal<'all' | 'files'>('all');
  open(scope: 'all' | 'files' = 'all'): void {
    this.scope.set(scope);
    this.visible.set(true);
  }
}
