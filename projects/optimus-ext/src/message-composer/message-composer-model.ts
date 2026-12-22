/** A file waiting to be sent. */
export interface OxComposerFile {
  readonly key: number;
  readonly file: File;
  /** A local address of a picture's preview, or `null` for another kind of file. */
  readonly preview: string | null;
}

/** What the composer hands over when sent. */
export interface OxComposerSubmit {
  /** The text as typed, trimmed. */
  readonly text: string;
  readonly files: readonly File[];
  /** The id of the message answered, `null` when it is not a reply. */
  readonly replyTo: string | null;
}

/** The message being answered, as the banner above the field shows it. */
export interface OxComposerReply {
  readonly id: string;
  /** Already translated or a name: "Bo Jansen". */
  readonly author: string;
  /** One line of what was said, as plain text. */
  readonly text: string;
}

/** Why a file was not taken. */
export interface OxComposerRefusal {
  readonly reason: 'tooLarge';
  readonly name: string;
}

/** What a field edit made of the text: the new text and where the selection is after it. */
export interface OxComposerEdit {
  readonly value: string;
  readonly start: number;
  readonly end: number;
}

/** The text with `text` in place of the selection `start` to `end`, the caret after it. */
export function insertAtSelection(value: string, start: number, end: number, text: string): OxComposerEdit {
  const caret = start + text.length;
  return { value: value.slice(0, start) + text + value.slice(end), start: caret, end: caret };
}

/**
 * The selection wrapped in `before` and `after` (`**` and `**` for bold), still selected. With nothing
 * selected the pair is inserted and the caret put between. Wrapping text that is already wrapped
 * unwraps it.
 */
export function wrapSelection(value: string, start: number, end: number, before: string, after = before): OxComposerEdit {
  const selected = value.slice(start, end);
  const outside = value.slice(start - before.length, start) === before && value.slice(end, end + after.length) === after && (before !== '' || after !== '');
  if (outside) {
    return { value: value.slice(0, start - before.length) + selected + value.slice(end + after.length), start: start - before.length, end: end - before.length };
  }
  return { value: value.slice(0, start) + before + selected + after + value.slice(end), start: start + before.length, end: end + before.length };
}

/** Puts `prefix` (`- `, `> `) before each line the selection touches, or takes it away when every one has it. */
export function prefixLines(value: string, start: number, end: number, prefix: string): OxComposerEdit {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  const stop = value.indexOf('\n', end);
  const to = stop === -1 ? value.length : stop;
  const lines = value.slice(from, to).split('\n');
  const all = lines.every((line) => line.startsWith(prefix));
  const next = lines.map((line) => (all ? line.slice(prefix.length) : prefix + line)).join('\n');
  return { value: value.slice(0, from) + next + value.slice(to), start: from, end: from + next.length };
}

/** Whether there is something to send: some text or a file, and the composer is not disabled. */
export function canSendMessage(value: string, files: number, disabled: boolean): boolean {
  return !disabled && (value.trim().length > 0 || files > 0);
}

/** The icon of a file that has no preview. */
export function composerFileIcon(file: { readonly type: string }): string {
  return file.type.startsWith('audio/') ? 'pi pi-microphone' : file.type === 'application/pdf' ? 'pi pi-file-pdf' : 'pi pi-file';
}
