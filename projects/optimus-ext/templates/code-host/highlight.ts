export type Tone = 'keyword' | 'string' | 'comment' | 'number' | 'name' | 'plain';
export interface Piece {
  readonly text: string;
  readonly tone: Tone;
}

const WORDS = 'import|from|export|default|const|let|var|function|return|class|extends|interface|type|new|if|else|for|of|in|while|await|async|try|catch|throw|this|null|undefined|true|false|readonly|private|public|static|as|typeof|void';
const RULES: Readonly<Record<string, RegExp>> = {
  ts: new RegExp(`(?<comment>//.*|/\\*.*?\\*/)|(?<string>'(?:\\\\.|[^'\\\\])*'|"(?:\\\\.|[^"\\\\])*"|\`(?:\\\\.|[^\`\\\\])*\`)|(?<keyword>\\b(?:${WORDS})\\b)|(?<number>\\b\\d[\\d_.]*\\b)|(?<name>\\b[A-Z]\\w*|\\b\\w+(?=\\())`, 'g'),
  css: /(?<comment>\/\*.*?\*\/)|(?<string>'[^']*'|"[^"]*")|(?<keyword>--[\w-]+|@[\w-]+|[\w-]+(?=\s*:))|(?<number>#[\da-f]{3,8}\b|\b\d[\d.]*(?:px|rem|em|%|s|ms|fr)?)|(?<name>\.[\w-]+)/g,
  json: /(?<name>"(?:\\.|[^"\\])*"(?=\s*:))|(?<string>"(?:\\.|[^"\\])*")|(?<number>-?\b\d[\d.]*\b)|(?<keyword>\b(?:true|false|null)\b)/g,
  yml: /(?<comment>#.*)|(?<string>'[^']*'|"[^"]*")|(?<name>^\s*(?:- )?[\w-]+(?=:))|(?<number>\b\d[\d.]*\b)|(?<keyword>\b(?:true|false)\b)/g,
  html: /(?<comment><!--.*?-->)|(?<string>"[^"]*")|(?<keyword><\/?[\w-]+|\/?>)|(?<name>\b[\w-]+(?==))/g,
  md: /(?<keyword>^#{1,6} .*)|(?<string>`[^`]*`)|(?<name>\[[^\]]*\]\([^)]*\))|(?<number>^\s*(?:[-*]|\d+\.) )|(?<comment>^> .*)/g,
};
const KINDS: Readonly<Record<string, string>> = { ts: 'ts', js: 'ts', mjs: 'ts', css: 'css', json: 'json', yml: 'yml', html: 'html', md: 'md' };
export const kindOf = (path: string): string => path.split('.').at(-1) ?? '';
export const LANGUAGES: Readonly<Record<string, { readonly name: string; readonly color: string }>> = {
  ts: { name: 'TypeScript', color: 'var(--p-sky-500)' },
  css: { name: 'CSS', color: 'var(--p-violet-500)' },
  html: { name: 'HTML', color: 'var(--p-orange-500)' },
  md: { name: 'Markdown', color: 'var(--p-slate-400)' },
  yml: { name: 'YAML', color: 'var(--p-rose-400)' },
  json: { name: 'JSON', color: 'var(--p-amber-400)' },
};

/** The lines of a file, cut into pieces with a tone each. Enough for an example; use a real highlighter for a real app. */
export function highlight(text: string, path: string): readonly (readonly Piece[])[] {
  const rule = RULES[KINDS[kindOf(path)] ?? ''];
  let inside = false;
  return text.replace(/\n$/, '').split('\n').map((line) => {
    // A comment that goes on over more lines.
    const starts = inside || /^\s*\/\*(?!.*\*\/)/.test(line);
    if (starts) {
      inside = !line.includes('*/');
      return [{ text: line, tone: 'comment' }];
    }
    if (!rule) return [{ text: line, tone: 'plain' }];
    const pieces: Piece[] = [];
    let at = 0;
    for (const match of line.matchAll(rule)) {
      if (match.index > at) pieces.push({ text: line.slice(at, match.index), tone: 'plain' });
      pieces.push({ text: match[0], tone: Object.entries(match.groups ?? {}).find(([, own]) => own !== undefined)![0] as Tone });
      at = match.index + match[0].length;
    }
    if (at < line.length) pieces.push({ text: line.slice(at), tone: 'plain' });
    return pieces;
  });
}
