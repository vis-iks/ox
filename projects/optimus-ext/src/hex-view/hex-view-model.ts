/** One row of a hex dump: its offset and the bytes on it. */
export interface HexRow {
  readonly offset: number;
  readonly bytes: readonly number[];
}

/** Bytes of `input`: a string as UTF-8, bytes as they are. */
export function toBytes(input: string | Uint8Array): Uint8Array {
  return typeof input === 'string' ? new TextEncoder().encode(input) : input;
}

/** `bytes` cut into rows of `perRow`, at most `limit` bytes in all. */
export function hexRows(bytes: Uint8Array, perRow = 16, limit = bytes.length): readonly HexRow[] {
  const rows: HexRow[] = [];
  const end = Math.min(bytes.length, limit);
  for (let offset = 0; offset < end; offset += perRow) {
    rows.push({ offset, bytes: Array.from(bytes.subarray(offset, Math.min(offset + perRow, end))) });
  }
  return rows;
}

/** Two upper-case hex digits. */
export function hexByte(byte: number): string {
  return byte.toString(16).toUpperCase().padStart(2, '0');
}

/** An offset as eight hex digits, `0000001A`. */
export function hexOffset(offset: number): string {
  return offset.toString(16).toUpperCase().padStart(8, '0');
}

/** The printable ASCII character of a byte, `.` for anything else. */
export function asciiChar(byte: number): string {
  return byte >= 0x20 && byte < 0x7f ? String.fromCharCode(byte) : '.';
}

/** A selection from `anchor` to `focus` (either order) as an inclusive [start, end]. */
export function selectionRange(anchor: number | null, focus: number | null): readonly [number, number] | null {
  if (anchor === null || focus === null) return null;
  return anchor <= focus ? [anchor, focus] : [focus, anchor];
}

/** The bytes of an inclusive range as hex, `48 65 6C`. */
export function hexText(bytes: Uint8Array, range: readonly [number, number] | null): string {
  return range ? Array.from(bytes.subarray(range[0], range[1] + 1), hexByte).join(' ') : '';
}

/**
 * Where a key moves the cursor to, as a byte index: arrows by one byte or one row, Home and End to
 * the start and end of the row (with Ctrl or Command of the whole dump). `null` for a key that does
 * not move it. `at` is where the cursor is, `last` the index of the last byte shown.
 */
export function moveCursor(key: string, at: number, perRow: number, last: number, ctrl = false): number | null {
  let next: number;
  switch (key) {
    case 'ArrowRight':
      next = at + 1;
      break;
    case 'ArrowLeft':
      next = at - 1;
      break;
    case 'ArrowDown':
      next = at + perRow;
      break;
    case 'ArrowUp':
      next = at - perRow;
      break;
    case 'Home':
      next = ctrl ? 0 : at - (at % perRow);
      break;
    case 'End':
      next = ctrl ? last : at - (at % perRow) + perRow - 1;
      break;
    default:
      return null;
  }
  return Math.max(0, Math.min(last, next));
}
