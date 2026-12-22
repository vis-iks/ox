import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { DIFF_TRANSLATION_KEYS, OxDiff } from './diff';
import type { DiffAnchor } from './diff-lines';

const OLD = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'].join('\n');
const NEW = OLD.replace('six', 'SIX').replace('eleven', 'eleven\ntwelve');

function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxDiff);
  for (const [name, value] of Object.entries({ oldText: OLD, newText: NEW, ariaLabel: 'Changes', ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

@Component({
  imports: [OxDiff],
  template: `
    <ox-diff [oldText]="old" [newText]="next" ariaLabel="Changes" commentable [annotated]="annotated" (onLineComment)="picked.set($event)">
      <ng-template #lineAfter let-anchor><em class="thread">{{ anchor.side }}:{{ anchor.line }}</em></ng-template>
    </ox-diff>
  `,
})
class ReviewHost {
  readonly old = 'a\nb\nc';
  readonly next = 'a\nB\nc';
  readonly annotated: DiffAnchor[] = [{ side: 'new', line: 2 }];
  readonly picked = signal<DiffAnchor | null>(null);
}

describe('OxDiff', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows the stats and numbered lines with a sign and words, not colour alone', () => {
    const { host } = render({});
    expect(host.querySelector('.ox-diff-stat-added')?.textContent).toBe('+2 added');
    expect(host.querySelector('.ox-diff-stat-removed')?.textContent).toBe('−1 removed');
    expect(host.querySelector('[role="table"]')?.getAttribute('aria-label')).toBe('Changes');
    const removed = host.querySelector('.ox-diff-side-removed')!;
    expect(removed.querySelector('.ox-diff-sign')?.textContent).toBe('−');
    expect(removed.querySelector('.ox-diff-sr-only')?.textContent).toBe('Removed:');
    expect(removed.querySelector('.ox-diff-text')?.textContent).toBe('six');
  });

  it('folds long unchanged runs and opens them on click', () => {
    const { fixture, host } = render({ context: 1 });
    const fold = host.querySelector<HTMLButtonElement>('.ox-diff-fold')!;
    expect(fold.textContent).toContain('unchanged lines');
    const before = host.querySelectorAll('.ox-diff-row').length;
    fold.click();
    fixture.detectChanges();
    expect(host.querySelectorAll('.ox-diff-row').length).toBeGreaterThan(before);
  });

  it('marks the changed words inside a rewritten line', () => {
    const { host } = render({ oldText: 'the quick brown fox', newText: 'the quick red fox' });
    expect([...host.querySelectorAll('.ox-diff-hl')].map((mark) => mark.textContent)).toEqual(['brown', 'red']);
  });

  it('switches to side by side with Before and After columns, from the select button', () => {
    const { fixture, host } = render({});
    expect(host.querySelector('.ox-diff-split')).toBeNull();
    host.querySelectorAll<HTMLElement>('.p-togglebutton')[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mode()).toBe('split');
    expect(host.querySelector('.ox-diff-split')).not.toBeNull();
    expect([...host.querySelectorAll('[role="columnheader"]')].map((h) => h.textContent)).toEqual(['Before', 'After']);
  });

  it('says so when the two texts are identical', () => {
    const { host } = render({ oldText: 'x', newText: 'x' });
    expect(host.querySelector('[role="status"]')?.textContent).toContain('identical');
  });

  it('hides the bar and drops the frame', () => {
    const { host } = render({ showBar: false, flush: true });
    expect(host.querySelector('.ox-diff-bar')).toBeNull();
    expect(host.querySelector('.ox-diff-flush')).not.toBeNull();
  });

  it('puts the review note under an annotated line and reports a comment click', () => {
    const fixture = TestBed.createComponent(ReviewHost);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.thread')?.textContent).toBe('new:2');
    const plus = host.querySelectorAll<HTMLButtonElement>('.ox-diff-plus');
    expect(plus[0].getAttribute('aria-label')).toBe('Comment on line 1');
    plus[2].click();
    expect(fixture.componentInstance.picked()).toEqual({ side: 'new', line: 2 });
  });

  it('reads its words from Optimus translation', () => {
    const fixture = TestBed.createComponent(OxDiff);
    TestBed.inject(Optimus).setTranslation({ [DIFF_TRANSLATION_KEYS.added]: '+{count} erbij', aria: { [DIFF_TRANSLATION_KEYS.addedLine]: 'Toegevoegd:' } } as never);
    fixture.componentRef.setInput('oldText', 'a');
    fixture.componentRef.setInput('newText', 'a\nb');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-diff-stat-added')?.textContent).toBe('+1 erbij');
    expect(host.querySelector('.ox-diff-side-added .ox-diff-sr-only')?.textContent).toBe('Toegevoegd:');
  });
});
