import { escapeHtml as safe } from './text-tools';

function inline(text: string): string {
  return safe(text)
    .split(/(`[^`]+`)/)
    .map((part) =>
      part.startsWith('`') && part.length > 1
        ? `<code>${part.slice(1, -1)}</code>`
        : part
            .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, words: string, href: string) => `<a href="${href}">${words}</a>`)
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\*([^*]+)\*/g, '<em>$1</em>'),
    )
    .join('');
}

/** The Markdown a repository is written in (headings, lists, tasks, quotes, code, links) as HTML for `ox-rich-text-view`. */
export function markdownToHtml(text: string): string {
  const out: string[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const take = (match: RegExp) => {
      const own: string[] = [];
      while (i < lines.length && match.test(lines[i])) own.push(lines[i++].replace(match, ''));
      i--;
      return own;
    };
    const heading = /^(#{1,6}) (.*)/.exec(line);
    if (line.startsWith('```')) {
      const end = lines.indexOf('```', i + 1);
      out.push(`<pre><code>${safe(lines.slice(i + 1, end === -1 ? undefined : end).join('\n'))}</code></pre>`);
      i = end === -1 ? lines.length : end;
    } else if (heading) out.push(`<h${Math.min(heading[1].length, 3)}>${inline(heading[2])}</h${Math.min(heading[1].length, 3)}>`);
    else if (/^- \[[ x]\] /.test(line)) out.push(`<ul class="ox-rich-text-tasks">${take(/^- (?=\[)/).map((own) => `<li${own.startsWith('[x]') ? ' class="ox-rich-text-done"' : ''}><p>${inline(own.slice(4))}</p></li>`).join('')}</ul>`);
    else if (/^[-*] /.test(line)) out.push(`<ul>${take(/^[-*] /).map((own) => `<li><p>${inline(own)}</p></li>`).join('')}</ul>`);
    else if (/^\d+\. /.test(line)) out.push(`<ol>${take(/^\d+\. /).map((own) => `<li><p>${inline(own)}</p></li>`).join('')}</ol>`);
    else if (/^> /.test(line)) out.push(`<blockquote><p>${inline(take(/^> /).join(' '))}</p></blockquote>`);
    else if (line.trim()) out.push(`<p>${inline(take(/^(?![#>`]|[-*] |\d+\. |$)/).join(' '))}</p>`);
  }
  return out.join('');
}
