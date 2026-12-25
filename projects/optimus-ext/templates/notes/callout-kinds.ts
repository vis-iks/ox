/** The kinds of callout, each with its picture and a hue of the theme. */
export interface CalloutKind {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly hue: string;
}
export const CALLOUTS: readonly CalloutKind[] = [
  { id: 'note', name: 'Note', icon: 'pi pi-pencil', hue: 'blue' },
  { id: 'abstract', name: 'Summary', icon: 'pi pi-clipboard', hue: 'cyan' },
  { id: 'info', name: 'Info', icon: 'pi pi-info-circle', hue: 'sky' },
  { id: 'todo', name: 'To do', icon: 'pi pi-check-circle', hue: 'blue' },
  { id: 'tip', name: 'Tip', icon: 'pi pi-lightbulb', hue: 'teal' },
  { id: 'success', name: 'Done', icon: 'pi pi-check', hue: 'green' },
  { id: 'question', name: 'Question', icon: 'pi pi-question-circle', hue: 'yellow' },
  { id: 'warning', name: 'Warning', icon: 'pi pi-exclamation-triangle', hue: 'orange' },
  { id: 'failure', name: 'Failure', icon: 'pi pi-times', hue: 'red' },
  { id: 'danger', name: 'Danger', icon: 'pi pi-bolt', hue: 'red' },
  { id: 'example', name: 'Example', icon: 'pi pi-list', hue: 'violet' },
  { id: 'quote', name: 'Quote', icon: 'pi pi-comment', hue: 'slate' },
];
/** Other words that people use for the same thing. */
const ALSO: Readonly<Record<string, string>> = { summary: 'abstract', tldr: 'abstract', hint: 'tip', important: 'tip', check: 'success', done: 'success', help: 'question', faq: 'question', caution: 'warning', attention: 'warning', fail: 'failure', missing: 'failure', error: 'danger', bug: 'danger', cite: 'quote' };

export function calloutKind(word: string): CalloutKind {
  const id = word.toLowerCase();
  return CALLOUTS.find((own) => own.id === (ALSO[id] ?? id)) ?? CALLOUTS[0];
}
