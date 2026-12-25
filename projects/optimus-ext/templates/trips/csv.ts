/** Rows as text for a spreadsheet. */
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
