import { Component, computed, inject, input } from '@angular/core';
import { OxRichTextView, type RichTextMentionPress } from 'optimus-ext/rich-text';
import { Filters } from './filters';
import { Issues } from './issues';
import { Project } from './project';

/** Makes links of the names of issues (`FER-24`) in a text, but not inside code or another link. */
export function withIssueLinks(html: string, known: (key: string) => boolean): string {
  let inside = 0;
  return html
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (/^<(?:a|code|pre)\b/.test(part)) inside++;
      else if (/^<\/(?:a|code|pre)>/.test(part)) inside--;
      return part.startsWith('<') || inside ? part : part.replace(/\b[A-Z]{2,5}-\d+\b/g, (key) => (known(key) ? `<a href="#/${key}">${key}</a>` : key));
    })
    .join('');
}

/** What someone wrote. The name of an issue opens it, and somebody's name shows what that person does. */
@Component({
  selector: 'ox-tracker-text',
  imports: [OxRichTextView],
  template: `<ox-rich-text-view mentionLinks [html]="linked()" (onMention)="mention($event)" (click)="follow($event)" />`,
  styles: `:host { display: block; min-width: 0; }`,
})
export class TextView {
  private readonly issues = inject(Issues);
  private readonly filters = inject(Filters);
  private readonly project = inject(Project);
  readonly html = input.required<string>();
  protected readonly linked = computed(() => withIssueLinks(this.html(), (key) => !!this.issues.get(key)));

  protected follow(event: MouseEvent): void {
    const key = /^#\/(.+)$/.exec((event.target as Element).closest('a')?.getAttribute('href') ?? '')?.[1];
    if (!key) return;
    event.preventDefault();
    this.project.open(key);
  }
  protected mention({ char, id, label }: RichTextMentionPress): void {
    if (char === '#') return this.project.open(label);
    const person = this.project.people.find((own) => own.id === id || own.id === label || own.name === id);
    if (!person) return;
    this.filters.clear();
    this.filters.people.set([person.id]);
    this.project.show('list');
  }
}
