import { type TextSegment, highlightSegments } from './log-viewer-text';

/**
 * ANSI SGR colour codes (`\u001b[31m`) turned into styled spans for a log. Only the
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

/** One line of output as spans; adjacent text in the same style stays one span. */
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

/** A piece of a message: whether it matched the search, and the ANSI style it was written in, if any. */
export interface LogSegment extends TextSegment {
  readonly style?: AnsiSpan;
}

/** A message in pieces: cut where a match of `query` begins or ends and where its ANSI style changes. A match may run over a change of style. */
export function logSegments(message: string, query: string): readonly LogSegment[] {
  if (!message.includes('\u001b')) return highlightSegments(message, query);
  const spans = parseAnsi(message);
  const segments: LogSegment[] = [];
  let index = 0;
  let from = 0;
  for (const part of highlightSegments(spans.map((span) => span.text).join(''), query)) {
    for (let left = part.text.length; left > 0; ) {
      const span = spans[index];
      const text = span.text.slice(from, from + left);
      segments.push({ text, match: part.match, style: span });
      left -= text.length;
      from += text.length;
      if (from === span.text.length) [index, from] = [index + 1, 0];
    }
  }
  return segments;
}
