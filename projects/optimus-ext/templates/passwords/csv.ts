/** Reads a file with commas, semicolons or tabs, with quotes around what has one in it. A space in quotes stays: it may belong to a password. */
export function parseCsv(file: string): readonly (readonly string[])[] {
  const text = file.replace(/^\ufeff/, '');
  const head = text.split(/\r?\n/, 1)[0] ?? '';
  const comma = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows: string[][] = [[]];
  let [cell, quoted, exact] = ['', false, false];
  const close = () => {
    rows.at(-1)!.push(exact ? cell : cell.trim());
    [cell, exact] = ['', false];
  };
  for (let at = 0; at < text.length; at++) {
    const sign = text[at];
    if (quoted) {
      if (sign !== '"') cell += sign;
      else if (text[at + 1] === '"') cell += text[at++];
      else quoted = false;
    } else if (sign === '"' && !cell.trim()) [cell, quoted, exact] = ['', true, true];
    else if (sign === comma) close();
    else if (sign === '\n') {
      close();
      rows.push([]);
    } else if (sign !== '\r') cell += sign;
  }
  close();
  return rows.filter((row) => row.some(Boolean));
}

/** Everything is written as it is, also what begins as a formula: a password with a sign too many opens nothing. */
export const toCsv = (rows: readonly (readonly string[])[]): string => rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\r\n');

/** Gives the browser a file to keep. */
export function download(name: string, href: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = name;
  link.click();
}
export function downloadText(name: string, text: string, type: string): void {
  const href = URL.createObjectURL(new Blob([text], { type }));
  download(name, href);
  URL.revokeObjectURL(href);
}
