import { Component } from '@angular/core';
import { OxKbd } from 'optimus-ext/kbd';

/**
 * Basic
 * The key caps of a shortcut, as given: write `⌘` or `Ctrl` for the platform you show.
 */
@Component({
  selector: 'ox-demo-kbd-basic',
  imports: [OxKbd],
  template: `<ox-kbd [keys]="['Ctrl', 'K']" />`,
})
export class KbdBasicDemo {}

/**
 * Sequence
 * `separator` changes what stands between the keys: a chord needs `+`, a sequence of presses reads better with a word.
 */
@Component({
  selector: 'ox-demo-kbd-sequence',
  imports: [OxKbd],
  template: `
    <p>Go to inbox <ox-kbd [keys]="['G', 'I']" separator="then" /></p>
    <p>Help <ox-kbd [keys]="['?']" /></p>
  `,
})
export class KbdSequenceDemo {}
