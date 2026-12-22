import { Component, signal } from '@angular/core';
import { type DiffAnchor, type DiffMode, OxDiff, anchorKey } from 'optimus-ext/diff';

const OLD = `server:
  port: 8080
  timeout: 30
  retries: 3
logging:
  level: info
`;
const NEW = `server:
  port: 8081
  timeout: 30
  retries: 5
logging:
  level: debug
  format: json
`;

/**
 * Basic
 * Two texts compared line by line, with the words that changed inside a line marked and unchanged stretches folded.
 */
@Component({
  selector: 'ox-demo-diff-basic',
  imports: [OxDiff],
  template: `<ox-diff [oldText]="oldText" [newText]="newText" ariaLabel="Changes to config.yaml" />`,
})
export class DiffBasicDemo {
  readonly oldText = OLD;
  readonly newText = NEW;
}

/**
 * Side by side
 * `[(mode)]` switches between one column and two; `oldLabel` and `newLabel` name the columns.
 */
@Component({
  selector: 'ox-demo-diff-split',
  imports: [OxDiff],
  template: `<ox-diff [oldText]="oldText" [newText]="newText" [(mode)]="mode" oldLabel="main" newLabel="feature/ports" [context]="1" wrap />`,
})
export class DiffSplitDemo {
  readonly oldText = OLD;
  readonly newText = NEW;
  readonly mode = signal<DiffMode>('split');
}

/**
 * Template
 * With `commentable` each line has a "+" that emits `onLineComment`; `lineAfter` draws what sits under the lines listed in `annotated`.
 */
@Component({
  selector: 'ox-demo-diff-template',
  imports: [OxDiff],
  template: `
    <ox-diff [oldText]="oldText" [newText]="newText" commentable [annotated]="threads()" (onLineComment)="comment($event)">
      <ng-template #lineAfter let-anchor><em>Comment on {{ anchor.side }} line {{ anchor.line }}</em></ng-template>
    </ox-diff>
  `,
})
export class DiffTemplateDemo {
  readonly oldText = OLD;
  readonly newText = NEW;
  readonly threads = signal<readonly DiffAnchor[]>([{ side: 'new', line: 2 }]);

  comment(anchor: DiffAnchor): void {
    this.threads.update((list) => (list.some((item) => anchorKey(item) === anchorKey(anchor)) ? list : [...list, anchor]));
  }
}
