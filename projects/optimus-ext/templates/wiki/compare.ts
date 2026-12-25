import { diffSequences } from 'optimus-ext/diff';

const parse = (html: string): HTMLElement => new DOMParser().parseFromString(html, 'text/html').body;
/** What holds other blocks: these are compared part by part, so a new row does not make a whole table new. */
const HOLDERS = new Set(['UL', 'OL', 'LI', 'TABLE', 'TBODY', 'TR', 'TD', 'TH', 'DIV', 'DETAILS', 'BLOCKQUOTE']);
const wordsOf = (element: Element): Set<string> => new Set(element.textContent!.toLowerCase().split(/\W+/).filter(Boolean));
/** Whether one block grew out of the other: the same kind, with enough words in common. */
function alike(a: Element, b: Element): boolean {
  if (a.tagName !== b.tagName || a.className !== b.className) return false;
  if (a.tagName === 'TABLE' || a.tagName === 'TBODY') return true;
  const [before, after] = [wordsOf(a), wordsOf(b)];
  const both = [...before].filter((word) => after.has(word)).length;
  return both > 0 && both >= Math.min(before.size, after.size) * 0.4;
}
const marked = (element: Element, name: 'gone' | 'new'): string => {
  const copy = element.cloneNode(true) as Element;
  copy.classList.add(name);
  return copy.outerHTML;
};

/** The words of one block that came and went, with the layout it has now. */
function wordsBetween(before: string, after: string): string {
  const tokens = (html: string): readonly string[] => html.match(/<[^>]+>|&\w+;|\d+(?:[.,:]\d+)*|[\p{L}\p{N}]+|\s+|./gu) ?? [];
  let html = '';
  let open: '' | 'ins' | 'del' = '';
  const put = (text: string, way: '' | 'ins' | 'del') => {
    if (way !== open) html += `${open ? `</${open}>` : ''}${way ? `<${way}>` : ''}`;
    open = way;
    html += text;
  };
  for (const { kind, text } of diffSequences(tokens(before), tokens(after))) {
    const tag = text.startsWith('<');
    if (kind === 'removed') { if (!tag) put(text, 'del'); }
    else put(text, kind === 'added' && !tag ? 'ins' : '');
  }
  put('', '');
  return html;
}

function one(before: Element, after: Element): string {
  if (before.outerHTML === after.outerHTML) return after.outerHTML;
  const copy = after.cloneNode(false) as Element;
  const blocks = HOLDERS.has(after.tagName) && after.children.length > 0 && before.children.length > 0;
  copy.innerHTML = blocks ? all(before, after) : wordsBetween(before.innerHTML, after.innerHTML);
  return copy.outerHTML;
}
function all(before: Element, after: Element): string {
  const [old, now] = [[...before.children], [...after.children]];
  let [gone, come]: [Element[], Element[]] = [[], []];
  let html = '';
  let [i, j] = [0, 0];
  const flush = () => {
    for (const element of come) {
      const at = gone.findIndex((own) => alike(own, element));
      html += gone.splice(0, Math.max(at, 0)).map((own) => marked(own, 'gone')).join('');
      html += at < 0 ? marked(element, 'new') : one(gone.shift()!, element);
    }
    html += gone.map((own) => marked(own, 'gone')).join('');
    [gone, come] = [[], []];
  };
  for (const { kind } of diffSequences(old.map((own) => own.outerHTML), now.map((own) => own.outerHTML))) {
    if (kind === 'removed') gone.push(old[i++]);
    else if (kind === 'added') come.push(now[j++]);
    else {
      flush();
      html += now[j++].outerHTML;
      i++;
    }
  }
  flush();
  return html;
}

/** The page as it is after a change, with what came in `ins` or a block with `new`, and what went in `del` or a block with `gone`. */
export function compare(before: string, after: string): string {
  return all(parse(before), parse(after));
}
/** How many places are different. */
export const changesIn = (compared: string): number => parse(compared).querySelectorAll('ins, .new, .gone, del:not(ins + del)').length;
