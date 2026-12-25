import { readProperties, setProperty, splitNote } from './properties';
import { formatDate } from './words';

export interface Filling {
  readonly title: string;
  readonly at: Date;
  readonly dateForm: string;
  readonly timeForm: string;
}
/** Fills in `{{title}}`, `{{date}}` and `{{time}}`; `{{date:D MMMM}}` has its own way to write it. */
export function fill(template: string, { title, at, dateForm, timeForm }: Filling): string {
  return template.replace(/\{\{\s*(title|date|time)\s*(?::([^}]*))?\}\}/gi, (_, word: string, form?: string) =>
    word.toLowerCase() === 'title' ? title : formatDate(at, form?.trim() || (word.toLowerCase() === 'date' ? dateForm : timeForm)),
  );
}
/** Takes a filled template apart for a note that is there already: properties it does not have yet go to its own, and the rest is for the place of the caret. */
export function mergeTemplate(note: string, template: string): { readonly note: string; readonly body: string } {
  const { front, body } = splitNote(template);
  const own = new Map(readProperties(splitNote(note).front).map((property) => [property.name, property.value]));
  let next = note;
  for (const { name, value } of readProperties(front)) {
    const now = own.get(name);
    if (now === undefined || now === '') next = setProperty(next, name, value);
    else if (Array.isArray(now) && Array.isArray(value)) next = setProperty(next, name, [...new Set([...now, ...value])]);
  }
  return { note: next, body };
}
