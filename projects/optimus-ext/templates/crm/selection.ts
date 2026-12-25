import { Injectable, signal } from '@angular/core';
import type { Ref } from './model';

/** The records you ticked in a table, to change them together. */
@Injectable()
export class Selection {
  readonly refs = signal<readonly Ref[]>([]);
}
