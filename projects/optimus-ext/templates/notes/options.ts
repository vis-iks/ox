import { Injectable, signal } from '@angular/core';
import type { Mode, PropertyKind } from './model';

/** How somebody likes it. Keep these where you keep the settings of your app. */
@Injectable()
export class Options {
  /** How a note opens. */
  readonly mode = signal<Mode>('write');
  /** Lines no longer than is pleasant to read, also on a wide screen. */
  readonly readable = signal(true);
  readonly title = signal(true);
  readonly properties = signal(true);
  /** The bar with bold, lists and links under the note. */
  readonly bar = signal(false);
  /** The size of the letters in a note, in pixels. */
  readonly size = signal(16);

  /** Where a new note goes: at the top, beside the open one, or always in `newFolder`. */
  readonly newPlace = signal<'top' | 'beside' | 'folder'>('beside');
  readonly newFolder = signal('Inbox');
  readonly pictureFolder = signal('Drawings');
  /** When a note gets another name, the links to it change with it. */
  readonly follow = signal(true);
  readonly askDelete = signal(false);

  readonly dailyFolder = signal('Daily');
  readonly dailyForm = signal('YYYY-MM-DD');
  readonly dailyTemplate = signal('Daily note');
  readonly templateFolder = signal('Templates');
  readonly dateForm = signal('YYYY-MM-DD');
  readonly timeForm = signal('HH:mm');

  /** Keys that somebody chose for a command, in place of its own. None is an empty list. */
  readonly keys = signal<Readonly<Record<string, readonly string[]>>>({});
  /** The kind of a property where its value does not say it: an empty date. */
  readonly kinds = signal<Readonly<Record<string, PropertyKind>>>({ due: 'date', finished: 'date', launch: 'date', last: 'date', rating: 'number', serves: 'number' });
}
