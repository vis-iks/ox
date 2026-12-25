import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Card } from './card';
import { Editor } from './editor';
import { Hiring } from './hiring';
import { LOOK } from './look';
import type { Candidate } from './model';
import { PersonLink } from './parts';
import { firstName } from './words';

type Kind = 'note' | 'mail' | 'call';

/** Everything that happened with a candidate, and where you add to it: a note, a mail, or what was said on the phone. */
@Component({
  selector: 'ox-hrm-candidate-log',
  imports: [Card, Editor, FormsModule, OxRichTextView, OxTimeAgo, PersonLink, SelectButton],
  template: `
    <ox-hrm-card title="Everything so far">
      <div class="stack">
        <p-selectbutton size="small" ariaLabel="What to write" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(kinds)" [ngModel]="kind()" (ngModelChange)="kind.set($event)" />
        @for (own of [now()]; track own.id) { <ox-hrm-editor [key]="'log-' + own.id + '-' + candidate().id" [label]="own.name" [placeholder]="own.hint" [send]="own.send" (sent)="hiring.write(candidate().id, own.id, $event)" /> }
        <ol>
          @for (own of all(); track own.id) {
            <li><span class="dot"><i [class]="own.icon" aria-hidden="true"></i></span><div class="grow"><p>@if (own.by) { <ox-hrm-person bare [id]="own.by" /> } @else { <strong>{{ first() }}</strong> } {{ own.text }}<span class="muted small when"><ox-time-ago [at]="own.at" /></span></p>@if (own.html) { <ox-rich-text-view class="said" [html]="own.html" /> }</div></li>
          }
        </ol>
      </div>
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    p-selectbutton { justify-self: start; }
    ol { margin-top: 0.5rem; }
    li { position: relative; display: flex; gap: 0.75rem; padding-bottom: 1.125rem; }
    li:last-child { padding-bottom: 0; }
    li:not(:last-child)::before { position: absolute; top: 2.25rem; bottom: 0.25rem; left: calc(1rem - 1px); border-inline-start: 2px solid var(--p-content-border-color); content: ''; }
    .dot { display: grid; flex: none; width: 2rem; height: 2rem; place-items: center; border-radius: 50%; background: color-mix(in srgb, var(--p-content-hover-background) 80%, var(--p-content-background)); color: var(--p-text-muted-color); }
    .dot i { font-size: 0.875rem; }
    li p { padding-top: 0.25rem; overflow-wrap: anywhere; }
    li strong { font-weight: 500; }
    .when { margin-inline-start: 0.5rem; }
    .said { display: block; margin-top: 0.5rem; padding: 0.625rem 0.875rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
  `],
})
export class CandidateLog {
  protected readonly hiring = inject(Hiring);
  readonly candidate = input.required<Candidate>();
  protected readonly kinds: readonly { readonly id: Kind; readonly name: string; readonly hint: string; readonly send: string }[] = [
    { id: 'note', name: 'Note', hint: 'Only for us. @ names a colleague', send: 'Save' },
    { id: 'mail', name: 'Mail', hint: 'Goes to their mail address', send: 'Send' },
    { id: 'call', name: 'Phone call', hint: 'What was said', send: 'Save' },
  ];
  protected readonly kind = signal<Kind>('note');
  protected readonly now = computed(() => this.kinds.find(({ id }) => id === this.kind())!);
  protected readonly first = computed(() => firstName(this.candidate().name));
  protected readonly all = computed(() => this.hiring.tracesOf(this.candidate()));
}
