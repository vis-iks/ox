import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxLogConsole, OxLogConsoleHead, OxLogConsoleLine, OxLogConsoleState } from './log-console';
import { type ConsoleStep, formatConsoleTime, formatStepDuration, opensByItself, parseAnsi, stripAnsi } from './log-console-model';

const STEPS: readonly ConsoleStep[] = [
  { id: 'install', name: 'Install', status: 'success', durationMs: 12_400, lines: [{ text: 'npm ci' }, { time: '2026-10-10T09:42:03Z', text: '\u001b[32mok\u001b[0m 214 packages' }] },
  { id: 'test', name: 'Test', status: 'failed', durationMs: 187_000, lines: [{ text: '\u001b[31mFAIL\u001b[0m cart.spec.ts' }, { text: 'expected 3, got 4' }] },
  { id: 'deploy', name: 'Deploy', status: 'pending', durationMs: null, lines: [] },
];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('log console model', () => {
  it('returns plain text as one unstyled span', () => {
    expect(parseAnsi('npm ci')).toEqual([{ text: 'npm ci', color: null, bold: false, dim: false, italic: false, underline: false }]);
  });

  it('applies colours and resets', () => {
    expect(parseAnsi('\u001b[31merror\u001b[0m: build failed').map((span) => [span.text, span.color])).toEqual([
      ['error', 'red'],
      [': build failed', null],
    ]);
  });

  it('combines codes in one sequence and maps bright colours to the base colour', () => {
    expect(parseAnsi('\u001b[1;92mPASS\u001b[22;39m')[0]).toMatchObject({ text: 'PASS', color: 'green', bold: true });
  });

  it('treats an empty sequence as a reset and drops non-SGR escapes', () => {
    expect(parseAnsi('\u001b[33mwarn\u001b[m ok\u001b[2K').map((span) => [span.text, span.color])).toEqual([
      ['warn', 'yellow'],
      [' ok', null],
    ]);
  });

  it('keeps dim and underline, and turns them off with 22 and 24', () => {
    expect(parseAnsi('\u001b[2;4ma\u001b[22mb\u001b[24mc').map((span) => [span.text, span.dim, span.underline])).toEqual([
      ['a', true, true],
      ['b', false, true],
      ['c', false, false],
    ]);
  });

  it('merges adjacent text in the same style, and strips every escape', () => {
    expect(parseAnsi('\u001b[36ma\u001b[36mb')).toHaveLength(1);
    expect(stripAnsi('\u001b[1;31mfail\u001b[0m here\u001b[2K')).toBe('fail here');
  });

  it('writes a duration with a unit that fits, and a time without milliseconds', () => {
    expect([850, 12_400, 187_000, 3_720_000].map(formatStepDuration)).toEqual(['850 ms', '12.4 s', '3 m 07 s', '1 h 02 m']);
    expect(formatConsoleTime('2026-10-10T09:42:03.250Z', 'en-GB', 'UTC')).toBe('09:42:03');
    expect(opensByItself('running', 0) && opensByItself('failed', 0) && opensByItself('pending', 2)).toBe(true);
    expect(opensByItself('success', 0)).toBe(false);
  });
});

@Component({
  imports: [OxLogConsole, OxLogConsoleHead, OxLogConsoleLine],
  template: `
    <ox-log-console [steps]="steps" height="14rem">
      <ng-template oxLogConsoleHead let-view><b class="mine-head">{{ view.step.name }}={{ view.status }}</b></ng-template>
      <ng-template oxLogConsoleLine let-view><code class="mine-line">{{ view.number }}:{{ view.line.plain }}</code></ng-template>
    </ox-log-console>
  `,
})
class Slots {
  readonly steps = STEPS;
}

@Component({
  imports: [OxLogConsole, OxLogConsoleState],
  template: `
    <ox-log-console [steps]="steps" height="14rem" [searchDebounce]="0">
      <ng-template oxLogConsoleState><p class="busy"></p></ng-template>
    </ox-log-console>
  `,
})
class StateSlot {
  readonly steps = STEPS;
}

describe('OxLogConsole', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxLogConsole);
    document.body.appendChild(fixture.nativeElement);
    for (const [name, value] of Object.entries({ steps: STEPS, height: '14rem', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('shows steps with status in words and icon, opens the failed one and colours the output', async () => {
    const fixture = await render({ pt: { root: { 'data-x': 'y' } }, formatTime: () => '09:42' });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('section')?.getAttribute('aria-label')).toBe('Console output');
    const steps = [...host.querySelectorAll('details')];
    expect(steps.map((step) => step.open)).toEqual([false, true, false]);
    expect(steps.map((step) => step.querySelector('.ox-log-console-status')?.textContent)).toEqual(['Succeeded', 'Failed', 'Pending']);
    expect(steps.map((step) => step.querySelector('.ox-log-console-duration')?.textContent ?? null)).toEqual(['12.4 s', '3 m 07 s', null]);
    expect(steps[1].querySelector('.ox-log-console-ansi-red')?.textContent).toBe('FAIL');
    expect(steps[0].querySelector('.ox-log-console-time')?.textContent).toBe('09:42');
    expect(steps[2].querySelector('.ox-log-console-empty')?.textContent).toBe('No output yet.');
    fixture.destroy();
  });

  it('opens the steps a search matches, marks the lines and counts them', async () => {
    const fixture = await render({ search: 'packages' });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('details')?.open).toBe(true);
    expect(host.querySelector('mark')?.textContent).toBe('packages');
    expect(host.querySelector('[role="status"]')?.textContent).toBe('1 matching lines');
    fixture.destroy();
  });

  it('lets a step be opened and closed by hand, and keeps that', async () => {
    const fixture = await render();
    const host = fixture.nativeElement as HTMLElement;
    const test = host.querySelectorAll('details')[1];
    test.open = false;
    test.dispatchEvent(new Event('toggle'));
    fixture.componentRef.setInput('steps', [...STEPS]);
    fixture.detectChanges();
    await wait(20);
    expect(host.querySelectorAll('details')[1].open).toBe(false);
    fixture.destroy();
  });

  it('turns auto-scroll off when scrolled up and says so', async () => {
    const many: ConsoleStep[] = [{ id: 'a', name: 'Build', status: 'running', durationMs: 1, lines: Array.from({ length: 200 }, (_, i) => ({ text: `line ${i}` })) }];
    const fixture = await render({ steps: many, height: '8rem' });
    const screen = (fixture.nativeElement as HTMLElement).querySelector('section')!;
    await wait(50);
    screen.scrollTop = 0;
    screen.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(fixture.componentInstance.autoScroll()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).querySelector('.ox-log-console-auto-scroll')?.textContent).toContain('Auto-scroll off');
    fixture.destroy();
  });

  it('draws the header and the line you give it and keeps the folding', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine-head')].map((e) => e.textContent)).toEqual(['Install=Succeeded', 'Test=Failed', 'Deploy=Pending']);
    expect([...host.querySelectorAll('.mine-line')].map((e) => e.textContent)).toEqual(['1:npm ci', '2:ok 214 packages', '1:FAIL cart.spec.ts', '2:expected 3, got 4']);
    expect(host.querySelectorAll('summary')).toHaveLength(3);
    expect(host.querySelector('.ox-log-console-name')).toBeNull();
  });

  it('takes its words from the translation, also when it changes', async () => {
    const fixture = await render({ steps: [] });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-log-console-empty')?.textContent).toBe('No steps yet.');
    TestBed.inject(Optimus).setTranslation({ oxLogConsoleEmpty: 'Nog geen stappen.', aria: { oxLogConsoleLabel: 'Uitvoer' } } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-log-console-empty')?.textContent).toBe('Nog geen stappen.');
    expect(host.querySelector('section')?.getAttribute('aria-label')).toBe('Uitvoer');
    fixture.destroy();
  });

  it('puts what oxLogConsoleState holds in place of the steps and keeps the bar and the search', async () => {
    const fixture = TestBed.createComponent(StateSlot);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.busy')).not.toBeNull();
    expect(host.querySelector('details')).toBeNull();
    const input = host.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = 'x';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.querySelector('[role="status"]')).not.toBeNull();
    expect(host.querySelector('.ox-log-console-autoScroll, .ox-log-console-auto-scroll, button')).not.toBeNull();
    fixture.destroy();
  });

  it('applies a typed search after the debounce', async () => {
    const fixture = await render({ searchDebounce: 30 });
    const host = fixture.nativeElement as HTMLElement;
    const input = host.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = 'packages';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.querySelector('mark')).toBeNull();
    await wait(80);
    fixture.detectChanges();
    expect(host.querySelector('mark')).not.toBeNull();
    fixture.destroy();
  });
});
