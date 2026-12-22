/**
 * ANSI SGR colour codes (`\u001b[31m`) turned into styled spans for a build console. Only the
 * display attributes are read: colours (normal and bright, foreground only), bold, dim, italic,
 * underline and reset; every other escape sequence is dropped so it never shows as noise.
 * Colours are mapped to theme tones by the component, never to raw RGB.
 */

export type AnsiColor = 'black' | 'red' | 'green' | 'yellow' | 'blue' | 'magenta' | 'cyan' | 'white';

/** A run of text in one style. */
export interface AnsiSpan {
  readonly text: string;
  readonly color: AnsiColor | null;
  readonly bold: boolean;
  readonly dim: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
}

const COLORS: readonly AnsiColor[] = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
// eslint-disable-next-line no-control-regex
const ESCAPE = /\u001b\[([0-9;]*)([A-Za-z])/g;

interface Style {
  color: AnsiColor | null;
  bold: boolean;
  dim: boolean;
  italic: boolean;
  underline: boolean;
}

const plain = (): Style => ({ color: null, bold: false, dim: false, italic: false, underline: false });

function apply(style: Style, codes: readonly number[]): void {
  for (const code of codes.length ? codes : [0]) {
    if (code === 0) Object.assign(style, plain());
    else if (code === 1) style.bold = true;
    else if (code === 2) style.dim = true;
    else if (code === 3) style.italic = true;
    else if (code === 4) style.underline = true;
    else if (code === 22) style.bold = style.dim = false;
    else if (code === 23) style.italic = false;
    else if (code === 24) style.underline = false;
    else if (code >= 30 && code <= 37) style.color = COLORS[code - 30];
    else if (code >= 90 && code <= 97) style.color = COLORS[code - 90];
    else if (code === 39) style.color = null;
  }
}

/** One line of console output as spans; adjacent text in the same style stays one span. */
export function parseAnsi(line: string): readonly AnsiSpan[] {
  const spans: AnsiSpan[] = [];
  const style = plain();
  const push = (text: string): void => {
    if (!text) return;
    const last = spans.at(-1);
    if (last && last.color === style.color && last.bold === style.bold && last.dim === style.dim && last.italic === style.italic && last.underline === style.underline) {
      spans[spans.length - 1] = { ...last, text: last.text + text };
    } else {
      spans.push({ text, ...style });
    }
  };
  let from = 0;
  for (const match of line.matchAll(ESCAPE)) {
    push(line.slice(from, match.index));
    from = match.index + match[0].length;
    if (match[2] === 'm') {
      apply(
        style,
        match[1]
          .split(';')
          .filter((part) => part !== '')
          .map(Number),
      );
    }
  }
  push(line.slice(from));
  return spans;
}

/** The text of a line without any escape sequence: what search and copy see. */
export function stripAnsi(line: string): string {
  return line.replace(ESCAPE, '');
}

/** Where a step stands. */
export type ConsoleStepStatus = 'pending' | 'running' | 'success' | 'failed' | 'skipped';

/** One line of a step's output. */
export interface ConsoleLine {
  /** ISO 8601 instant the line was written, if known. */
  readonly time?: string;
  /** The text, ANSI colour codes allowed. */
  readonly text: string;
}

/** A step with its output: a stage of a build, a task of a job. */
export interface ConsoleStep {
  readonly id: string;
  readonly name: string;
  readonly status: ConsoleStepStatus;
  /** How long it ran (or has run so far), `null` before it starts. */
  readonly durationMs: number | null;
  readonly lines: readonly ConsoleLine[];
}

/** The icon classes of each status, in the step's header. */
export const CONSOLE_STEP_ICONS: Readonly<Record<ConsoleStepStatus, string>> = {
  pending: 'pi pi-circle',
  running: 'pi pi-spinner pi-spin',
  success: 'pi pi-check-circle',
  failed: 'pi pi-times-circle',
  skipped: 'pi pi-minus-circle',
};

/** `850 ms`, `12.4 s`, `3 m 07 s`, `1 h 02 m`. */
export function formatStepDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} m ${String(Math.floor(seconds % 60)).padStart(2, '0')} s`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} m`;
}

/** A line of a step, parsed once: its spans, its plain text and its formatted time. */
export interface ParsedConsoleLine {
  readonly spans: readonly AnsiSpan[];
  /** The text without escape sequences. */
  readonly plain: string;
  readonly time: string | null;
}

/** `HH:mm:ss` of an instant in `locale` and `timeZone` (the browser's when absent); the text itself when it is not a date. */
export function formatConsoleTime(iso: string, locale = 'en-GB', timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(date);
}

/** Whether a step is open without anyone having opened it: running, failed, or holding a search match. */
export function opensByItself(status: ConsoleStepStatus, matches: number): boolean {
  return status === 'running' || status === 'failed' || matches > 0;
}
