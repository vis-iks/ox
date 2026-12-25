import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { OxRichTextView, richTextToPlain } from 'optimus-ext/rich-text';
import { PEOPLE } from './data-people';
import { Face, StateIcon } from './parts';
import { Repo } from './repo';
import { Topics } from './topics';

/** Makes links of `#57` and `@ada` in a text, but not inside code or another link. */
export function withLinks(html: string, known: (number: number) => boolean): string {
  let inside = 0;
  return html
    .replace(/<span[^>]*ox-rich-text-mention[^>]*>([^<]*)<\/span>/g, '$1')
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (part.startsWith('<')) {
        if (/^<(?:a|code|pre)\b/.test(part)) inside++;
        else if (/^<\/(?:a|code|pre)>/.test(part)) inside--;
        return part;
      }
      if (inside) return part;
      return part
        .replace(/(^|[^\w&])#(\d+)\b/g, (all, before: string, number: string) => (known(Number(number)) ? `${before}<a href="#${number}">#${number}</a>` : all))
        .replace(/(^|[^\w])@(\w+)/g, (all, before: string, id: string) => (PEOPLE.some((person) => person.id === id) ? `${before}<a href="@${id}" class="ox-rich-text-mention">@${id}</a>` : all));
    })
    .join('');
}

/** What someone wrote. `#57` goes to that issue and `@ada` to what that person made, both with a card on hover. */
@Component({
  selector: 'ox-code-host-text',
  imports: [Face, OxHoverCard, OxRichTextView, StateIcon],
  template: `
    <ox-rich-text-view [html]="linked()" (click)="follow($event)" (pointerover)="over($event)" (pointerout)="out()" (focusin)="over($event)" (focusout)="out()" />
    <span [oxHoverCard]="about"></span>
    <ng-template #about>
      @if (topic(); as topic) {
        <div class="card">
          <span class="line"><ox-code-host-state [topic]="topic" /><strong>{{ topic.title }}</strong></span>
          <span class="muted">{{ topic.change ? 'Pull request' : 'Issue' }} #{{ topic.number }} by {{ repo.person(topic.author).name }}</span>
          <span class="few">{{ plain(topic.html) }}</span>
        </div>
      } @else if (person(); as person) {
        <div class="line who"><ox-code-host-face size="large" [id]="person.id" /><span class="card"><strong>{{ person.name }}</strong><span class="muted">{{ person.role }}</span></span></div>
      }
    </ng-template>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .card { display: grid; gap: 0.25rem; }
    .line { display: flex; align-items: center; gap: 0.5rem; }
    .who { gap: 0.75rem; }
    strong { font-weight: 600; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .few { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
  `,
})
export class TextView {
  protected readonly repo = inject(Repo);
  private readonly topics = inject(Topics);
  readonly html = input.required<string>();
  /** The folder a file is in, for the links in a readme. */
  readonly folder = input('');
  protected readonly linked = computed(() => withLinks(this.html(), (number) => !!this.topics.get(number)));
  protected readonly plain = richTextToPlain;
  private readonly target = signal('');
  protected readonly topic = computed(() => (this.target().startsWith('#') ? this.topics.get(Number(this.target().slice(1))) : undefined));
  protected readonly person = computed(() => (this.target().startsWith('@') ? this.repo.person(this.target().slice(1)) : undefined));
  private readonly card = viewChild.required(OxHoverCard);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  protected follow(event: MouseEvent): void {
    const href = (event.target as Element).closest('a')?.getAttribute('href') ?? '';
    if (!href || /^\w+:/.test(href)) return;
    event.preventDefault();
    this.out();
    if (/^#\d+$/.test(href)) this.topics.open(Number(href.slice(1)));
    else if (href.startsWith('@')) this.repo.go({ tab: 'issues', section: `author:${href.slice(1)}` });
    else this.repo.go({ tab: 'code', ref: this.repo.place().ref, path: new URL(href, `http://x/${this.folder()}`).pathname.slice(1) });
  }
  protected over(event: Event): void {
    const link = (event.target as Element).closest('a');
    const href = link?.getAttribute('href') ?? '';
    clearTimeout(this.timer());
    if (!link || !/^(#\d+|@\w+)$/.test(href)) return;
    this.timer.set(setTimeout(() => {
      this.card().hide();
      this.target.set(href);
      this.card().show(link);
    }, 400));
  }
  protected out(): void {
    clearTimeout(this.timer());
    this.timer.set(setTimeout(() => this.card().hide(), 150));
  }
}
