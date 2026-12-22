/**
 * A stack trace as text → its message and frames, for three common shapes:
 *
 * - JavaScript (V8): `    at handler (src/server.ts:42:7)` or `    at src/server.ts:42:7`
 * - Java: `\tat com.northstar.Checkout.pay(Checkout.java:88)` and `... 12 more`
 * - Go: `main.handler(0xc000…)` followed by `\t/app/server.go:42 +0x1d`
 *
 * Lines that are none of these belong to the message (before the first frame) or are kept as-is
 * (`Caused by:`, `goroutine 1 [running]:`) as separator frames. Pure; no Angular.
 */

export type StackFormat = 'js' | 'java' | 'go' | 'unknown';

export interface StackFrame {
  /** Index in `frames`, stable for tracking. */
  readonly index: number;
  readonly fn: string | null;
  readonly file: string | null;
  readonly line: number | null;
  readonly column: number | null;
  /** Your code (`true`) or a library, the runtime or a framework (`false`). */
  readonly app: boolean;
  /** The original text of the frame, for copy. */
  readonly raw: string;
  /** A line that is not a frame but splits the trace (`Caused by: …`, `goroutine 7 [chan receive]:`). */
  readonly separator: boolean;
}

export interface ParsedStack {
  readonly format: StackFormat;
  readonly message: string;
  readonly frames: readonly StackFrame[];
}

const JS_FRAME = /^\s*at\s+(?:(.+?)\s+\((.+?):(\d+)(?::(\d+))?\)|(.+?):(\d+)(?::(\d+))?)\s*$/;
const JS_NATIVE = /^\s*at\s+(.+?)\s+\((native|<anonymous>)\)\s*$/;
const JAVA_FRAME = /^\s*at\s+([\w$.<>/]+)\((?:([\w$.-]+):(\d+)|Native Method|Unknown Source)\)\s*$/;
const JAVA_MORE = /^\s*\.\.\.\s+\d+\s+more\s*$/;
const GO_FUNC = /^([\w./*()-]+)\((.*)\)\s*$/;
const GO_LOCATION = /^\s+(\S+\.go):(\d+)(?:\s+\+0x[0-9a-f]+)?\s*$/;
const SEPARATOR = /^(Caused by:|goroutine \d+ \[|Suppressed:)/;

/** Paths and packages that are libraries, the runtime or a framework rather than app code. */
const LIBRARY = [
  /node_modules\//,
  /^node:/,
  /^internal\//,
  /\/go\/pkg\/mod\//,
  /^\/usr\/(local\/)?go\//,
  /^runtime\./,
  /^net\/http\./,
  /\bvendor\//,
  /^(java|javax|jdk|sun|kotlin|scala)\./,
  /^(org\.(springframework|apache|postgresql|hibernate)|io\.netty|com\.fasterxml|reactor)\./,
  /^(async |new )?(Promise|Array|Function|Object)\./,
];

function isLibrary(fn: string | null, file: string | null, appPrefixes: readonly string[]): boolean {
  if (appPrefixes.length > 0) {
    return !appPrefixes.some((prefix) => (fn ?? '').startsWith(prefix) || (file ?? '').includes(prefix));
  }
  return LIBRARY.some((pattern) => (fn !== null && pattern.test(fn)) || (file !== null && pattern.test(file)));
}

/**
 * Parses `text`. `appPrefixes` (a package or folder like `com.northstar.` or `src/`) decide what
 * is app code when given; otherwise well-known library paths and packages are library frames.
 */
export function parseStackTrace(text: string, appPrefixes: readonly string[] = []): ParsedStack {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const message: string[] = [];
  const frames: StackFrame[] = [];
  let format: StackFormat = 'unknown';

  const add = (frame: Omit<StackFrame, 'index' | 'app' | 'separator'>, separator = false): void => {
    frames.push({ ...frame, index: frames.length, separator, app: !separator && !isLibrary(frame.fn, frame.file, appPrefixes) });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    let match: RegExpExecArray | null;
    if ((match = JAVA_FRAME.exec(line)) && (match[2] !== undefined || /Native Method|Unknown Source/.test(line))) {
      format = 'java';
      add({ fn: match[1], file: match[2] ?? null, line: match[3] ? Number(match[3]) : null, column: null, raw: line });
    } else if ((match = JS_NATIVE.exec(line))) {
      format = format === 'unknown' ? 'js' : format;
      add({ fn: match[1], file: null, line: null, column: null, raw: line });
    } else if ((match = JS_FRAME.exec(line))) {
      format = format === 'unknown' ? 'js' : format;
      const named = match[1] !== undefined;
      add({
        fn: named ? match[1] : null,
        file: named ? match[2] : match[5],
        line: Number(named ? match[3] : match[6]),
        column: (named ? match[4] : match[7]) ? Number(named ? match[4] : match[7]) : null,
        raw: line,
      });
    } else if ((match = GO_FUNC.exec(line)) && i + 1 < lines.length && GO_LOCATION.test(lines[i + 1])) {
      format = 'go';
      const location = GO_LOCATION.exec(lines[i + 1]);
      add({ fn: match[1], file: location?.[1] ?? null, line: location ? Number(location[2]) : null, column: null, raw: `${line}\n${lines[i + 1]}` });
      i++;
    } else if (frames.length === 0 && !JAVA_MORE.test(line) && !(message.length > 0 && SEPARATOR.test(line.trim()))) {
      message.push(line.trim());
    } else {
      add({ fn: null, file: null, line: null, column: null, raw: line.trim() }, true);
    }
  }
  return { format, message: message.join('\n'), frames };
}

/** Consecutive frames grouped so runs of library frames can fold into one row. */
export interface FrameGroup {
  readonly key: string;
  readonly library: boolean;
  readonly frames: readonly StackFrame[];
}

/** Groups consecutive library frames into one group each, so a run can fold into one row; every other frame is a group of its own. */
export function groupFrames(frames: readonly StackFrame[]): readonly FrameGroup[] {
  const groups: { key: string; library: boolean; frames: StackFrame[] }[] = [];
  for (const frame of frames) {
    const library = !frame.app && !frame.separator;
    const last = groups.at(-1);
    if (last && last.library && library) last.frames.push(frame);
    else groups.push({ key: `g${frame.index}`, library, frames: [frame] });
  }
  return groups;
}

/** Where a frame is, `file:line:column`, empty for a frame without a file. */
export function frameLocation(frame: StackFrame): string {
  if (!frame.file) return '';
  return [frame.file, frame.line, frame.column].filter((part) => part !== null).join(':');
}

/** One line of source under a frame. */
export interface SnippetLine {
  readonly number: number;
  readonly text: string;
  /** The line the frame points at. */
  readonly current: boolean;
}

/** The source of `file` in `sources`, matched exactly or by its ending (`/srv/app/cart.ts` and `cart.ts`). */
export function sourceOf(file: string, sources: Readonly<Record<string, string>> | null): string | null {
  if (!sources) return null;
  if (sources[file] !== undefined) return sources[file];
  const key = Object.keys(sources).find((name) => file.endsWith(`/${name}`) || name.endsWith(`/${file}`));
  return key ? sources[key] : null;
}

/** The lines of source around the frame's line, `context` above and below; `null` when the file or line is unknown. */
export function snippetLines(frame: StackFrame, sources: Readonly<Record<string, string>> | null, context = 3): readonly SnippetLine[] | null {
  const source = frame.file && frame.line ? sourceOf(frame.file, sources) : null;
  if (!source || !frame.line) return null;
  const lines = source.split('\n');
  const from = Math.max(1, frame.line - context);
  const to = Math.min(lines.length, frame.line + context);
  const out: SnippetLine[] = [];
  for (let number = from; number <= to; number++) out.push({ number, text: lines[number - 1], current: number === frame.line });
  return out;
}
