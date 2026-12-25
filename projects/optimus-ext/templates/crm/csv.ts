/** Reads a file with commas or semicolons, with quotes around what has one in it. */
export function parseCsv(text: string): readonly (readonly string[])[] {
  const head = text.split(/\r?\n/, 1)[0] ?? '';
  const comma = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows: string[][] = [[]];
  let [cell, quoted] = ['', false];
  for (let at = 0; at < text.length; at++) {
    const sign = text[at];
    if (quoted) {
      if (sign !== '"') cell += sign;
      else if (text[at + 1] === '"') cell += text[at++];
      else quoted = false;
    } else if (sign === '"' && !cell) quoted = true;
    else if (sign === comma || sign === '\n') {
      rows.at(-1)!.push(cell.trim());
      cell = '';
      if (sign === '\n') rows.push([]);
    } else if (sign !== '\r') cell += sign;
  }
  rows.at(-1)!.push(cell.trim());
  return rows.filter((row) => row.some(Boolean));
}

export function toCsv(rows: readonly (readonly (string | number | null)[])[]): string {
  // A cell that starts as a formula would run in a spreadsheet.
  const cell = (own: string | number | null): string => (typeof own === 'number' ? String(own) : `"${(own ?? '').replace(/^(?=[=+\-@])/, "'").replaceAll('"', '""')}"`);
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

/** Gives the browser a file to keep. */
export function download(name: string, text: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv' }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
