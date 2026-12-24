import { TestBed } from '@angular/core/testing';
import { OxStatusChecks } from './status-checks';
import { type StatusCheck, checkDuration, checksSummary, sortChecks } from './status-checks-model';

const CHECKS: readonly StatusCheck[] = [
  { id: 'build', name: 'Build', status: 'passed', durationMs: 48_000 },
  { id: 'unit', name: 'Unit tests', status: 'failed', detail: '3 failed', href: '#unit' },
  { id: 'e2e', name: 'Browser tests', status: 'running' },
];

describe('the model of the status checks', () => {
  it('takes the worst state for the whole', () => {
    expect(checksSummary(CHECKS)).toEqual({ status: 'failed', counts: { failed: 1, running: 1, queued: 0, passed: 1, skipped: 0 } });
    expect(checksSummary(CHECKS.slice(0, 1)).status).toBe('passed');
    expect(checksSummary([]).status).toBe('queued');
  });
  it('puts what failed first and writes a duration', () => {
    expect(sortChecks(CHECKS).map(({ id }) => id)).toEqual(['unit', 'e2e', 'build']);
    expect([400, 48_000, 187_000].map(checkDuration)).toEqual(['0 s', '48 s', '3 m 07 s']);
  });
});

describe('OxStatusChecks', () => {
  it('sums up, names each state, links and folds', () => {
    const fixture = TestBed.createComponent(OxStatusChecks);
    fixture.componentRef.setInput('checks', CHECKS);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-status-checks-headline')!.textContent).toBe('Some checks failed');
    expect(host.querySelector('.ox-status-checks-counts')!.textContent).toBe('1 failed, 1 running, 1 passed');
    expect([...host.querySelectorAll('li i')].map((icon) => icon.getAttribute('aria-label'))).toEqual(['failed', 'running', 'passed']);
    const pressed: string[] = [];
    fixture.componentInstance.onLink.subscribe(({ check, originalEvent }) => {
      originalEvent.preventDefault();
      pressed.push(check.id);
    });
    host.querySelector('a')!.click();
    expect(pressed).toEqual(['unit']);
    const header = host.querySelector('button')!;
    header.click();
    fixture.detectChanges();
    expect(header.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('ul')).toBeNull();
  });
});
