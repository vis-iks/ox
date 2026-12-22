import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxStackFrame, OxStackTrace } from './stack-trace';
import { groupFrames, parseStackTrace, snippetLines, sourceOf } from './stack-trace-model';

const JS = `TypeError: Cannot read properties of undefined (reading 'total')
    at computeTotal (src/checkout/cart.ts:42:17)
    at Array.map (<anonymous>)
    at /app/node_modules/express/lib/router/layer.js:95:5
    at processTicksAndRejections (node:internal/process/task_queues:95:5)`;

const JAVA = `java.lang.IllegalStateException: Reservation expired
\tat com.northstar.stock.Reservations.confirm(Reservations.java:118)
\tat com.northstar.stock.api.StockController.reserve(StockController.java:57)
\tat org.springframework.web.servlet.FrameworkServlet.service(FrameworkServlet.java:897)
\tat java.base/java.lang.Thread.run(Native Method)
Caused by: java.sql.SQLTimeoutException: query timed out
\tat org.postgresql.jdbc.PgStatement.execute(PgStatement.java:420)
\t... 12 more`;

const GO = `panic: runtime error: index out of range [3] with length 3

goroutine 42 [running]:
main.(*Router).dispatch(0xc0000a2000, {0x6c2f40, 0x3})
\t/srv/router/router.go:88 +0x1d4
net/http.HandlerFunc.ServeHTTP(0xc000010000, {0x7f1c2a, 0xc0001})
\t/usr/local/go/src/net/http/server.go:2136 +0x29`;

const SOURCES = { 'src/checkout/cart.ts': Array.from({ length: 60 }, (_, i) => `line ${i + 1}`).join('\n') };

describe('stack trace parser', () => {
  it('parses a JavaScript trace with named, anonymous and native frames', () => {
    const stack = parseStackTrace(JS);
    expect(stack.format).toBe('js');
    expect(stack.message).toBe("TypeError: Cannot read properties of undefined (reading 'total')");
    expect(stack.frames.map((frame) => [frame.fn, frame.file, frame.line, frame.column, frame.app])).toEqual([
      ['computeTotal', 'src/checkout/cart.ts', 42, 17, true],
      ['Array.map', null, null, null, false],
      [null, '/app/node_modules/express/lib/router/layer.js', 95, 5, false],
      ['processTicksAndRejections', 'node:internal/process/task_queues', 95, 5, false],
    ]);
  });

  it('parses a Java trace with a cause and an elided tail', () => {
    const stack = parseStackTrace(JAVA);
    expect(stack.format).toBe('java');
    expect(stack.message).toBe('java.lang.IllegalStateException: Reservation expired');
    expect(stack.frames[0]).toMatchObject({ fn: 'com.northstar.stock.Reservations.confirm', file: 'Reservations.java', line: 118, app: true });
    expect(stack.frames[2].app).toBe(false);
    expect(stack.frames[3]).toMatchObject({ fn: 'java.base/java.lang.Thread.run', file: null, app: false });
    expect(stack.frames[4]).toMatchObject({ separator: true, raw: 'Caused by: java.sql.SQLTimeoutException: query timed out' });
    expect(stack.frames.at(-1)).toMatchObject({ separator: true, raw: '... 12 more' });
  });

  it('parses a Go trace, pairing each function with its location line', () => {
    const stack = parseStackTrace(GO);
    expect(stack.format).toBe('go');
    expect(stack.message).toBe('panic: runtime error: index out of range [3] with length 3');
    expect(stack.frames.map((frame) => [frame.separator, frame.fn, frame.file, frame.line, frame.app])).toEqual([
      [true, null, null, null, false],
      [false, 'main.(*Router).dispatch', '/srv/router/router.go', 88, true],
      [false, 'net/http.HandlerFunc.ServeHTTP', '/usr/local/go/src/net/http/server.go', 2136, false],
    ]);
  });

  it('uses app prefixes when given, keeps unrecognised text as the message and folds library runs', () => {
    expect(parseStackTrace(JAVA, ['com.northstar.stock.api']).frames.slice(0, 2).map((frame) => frame.app)).toEqual([false, true]);
    expect(parseStackTrace('just a message\nsecond line')).toEqual({ format: 'unknown', message: 'just a message\nsecond line', frames: [] });
    expect(groupFrames(parseStackTrace(JS).frames).map((group) => [group.library, group.frames.length])).toEqual([
      [false, 1],
      [true, 3],
    ]);
  });

  it('cuts source around a line, matching a file by its ending', () => {
    const frame = parseStackTrace(JS).frames[0];
    expect(snippetLines(frame, SOURCES, 2)?.map((line) => [line.number, line.current])).toEqual([[40, false], [41, false], [42, true], [43, false], [44, false]]);
    expect(sourceOf('/srv/app/src/checkout/cart.ts', SOURCES)).toBe(SOURCES['src/checkout/cart.ts']);
    expect(snippetLines(frame, null)).toBeNull();
  });
});

@Component({
  imports: [OxStackTrace, OxStackFrame],
  template: `
    <ox-stack-trace [trace]="trace" [appPrefixes]="['src/']">
      <ng-template oxStackFrame let-view><b class="mine">{{ view.kind }}|{{ view.name }}|{{ view.location }}</b></ng-template>
    </ox-stack-trace>
  `,
})
class Slot {
  readonly trace = JS;
}

describe('OxStackTrace', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxStackTrace);
    for (const [name, value] of Object.entries({ trace: JS, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture;
  }

  it('shows the message, app frames apart and library frames folded', () => {
    const host = render({ pt: { root: { 'data-x': 'y' } } }).nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('.ox-stack-trace-message')?.textContent).toContain('TypeError');
    const app = host.querySelectorAll('.ox-stack-trace-frame-app');
    expect(app).toHaveLength(1);
    expect(app[0].textContent).toContain('computeTotal');
    expect(app[0].textContent).toContain('src/checkout/cart.ts:42:17');
    const fold = host.querySelector('details');
    expect(fold?.open).toBe(false);
    expect(fold?.querySelector('summary')?.textContent?.trim()).toBe('3 library frames');
    expect(host.querySelector('.ox-stack-trace-toggle')?.textContent).toContain('Show library frames (3)');
  });

  it('opens the library frames from the toggle, two-way', () => {
    const fixture = render();
    const host = fixture.nativeElement as HTMLElement;
    host.querySelector<HTMLButtonElement>('.ox-stack-trace-toggle button')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.showLibrary()).toBe(true);
    expect(host.querySelector('details')?.open).toBe(true);
    expect(host.querySelector('.ox-stack-trace-toggle')?.textContent).toContain('Hide library frames (3)');
  });

  it('opens an app frame to its source, the line it points at marked', () => {
    const host = render({ sources: SOURCES, contextLines: 1 }).nativeElement as HTMLElement;
    const pre = host.querySelector('pre');
    expect(pre?.getAttribute('aria-label')).toBe('Source of src/checkout/cart.ts');
    expect([...pre!.querySelectorAll('.ox-stack-trace-snippet-line')].map((e) => e.textContent)).toEqual(['41line 41', '42line 42', '43line 43']);
    expect(pre?.querySelector('.ox-stack-trace-snippet-line-current')?.textContent).toBe('42line 42');
  });

  it('keeps separators and says when there is nothing to parse', () => {
    const host = render({ trace: JAVA }).nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.ox-stack-trace-separator')].map((e) => e.textContent)).toEqual(['Caused by: java.sql.SQLTimeoutException: query timed out', '... 12 more']);
    expect((render({ trace: 'oops' }).nativeElement as HTMLElement).querySelector('.ox-stack-trace-none')?.textContent).toBe('No frames recognised in this trace.');
  });

  it('copies the text, reports it and says so', async () => {
    const fixture = render();
    const written: string[] = [];
    const reports: unknown[] = [];
    fixture.componentInstance.onCopy.subscribe((event) => reports.push(event));
    const original = navigator.clipboard.writeText.bind(navigator.clipboard);
    Object.defineProperty(navigator.clipboard, 'writeText', { value: (text: string) => (written.push(text), Promise.resolve()), configurable: true });
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.ox-stack-trace-copy button')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    Object.defineProperty(navigator.clipboard, 'writeText', { value: original, configurable: true });
    expect(written).toEqual([JS]);
    expect(reports).toEqual([{ text: JS, copied: true }]);
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')?.textContent?.trim()).toBe('Copied');
    expect((fixture.nativeElement as HTMLElement).querySelector('.ox-stack-trace-copy button')?.getAttribute('aria-label')).toBe('Copy the stack trace');
  });

  it('draws the frame you give it and keeps the rows and the fold', () => {
    const fixture = TestBed.createComponent(Slot);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toEqual(['App|computeTotal|src/checkout/cart.ts:42:17', 'Library|Array.map|', 'Library|(anonymous)|/app/node_modules/express/lib/router/layer.js:95:5', 'Library|processTicksAndRejections|node:internal/process/task_queues:95:5']);
    expect(host.querySelector('.ox-stack-trace-kind')).toBeNull();
    expect(host.querySelector('details summary')?.textContent).toContain('3 library frames');
  });

  it('takes its words from the translation, also when it changes', () => {
    const fixture = render({ trace: 'oops' });
    const host = fixture.nativeElement as HTMLElement;
    TestBed.inject(Optimus).setTranslation({ oxStackTraceNoFrames: 'Geen frames.' } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-stack-trace-none')?.textContent).toBe('Geen frames.');
  });
});
