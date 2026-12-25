import { Component, booleanAttribute, computed, inject, input, output, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Tag } from '@openng/optimus-ui/tag';
import { type Reaction, type ReactionEvent, OxReactionPicker, OxReactions } from 'optimus-ext/reactions';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Editor } from './editor';
import { LOOK } from './look';
import { Face } from './parts';
import { Repo } from './repo';
import { TextView } from './text';
import { copyText } from './text-tools';

/** What someone wrote: react, quote, copy its link, change it or take it away. */
@Component({
  selector: 'ox-code-host-comment',
  imports: [Button, Editor, Face, Menu, OxReactionPicker, OxReactions, OxTimeAgo, Tag, TextView],
  template: `
    <ox-code-host-face class="face" [id]="author()" />
    @if (editing()) {
      <ox-code-host-editor class="grow" closable focused send="Save" label="Change this text" [key]="'edit-' + key()" [start]="html()" (sent)="editing.set(false); changed.emit($event)" (left)="editing.set(false)" />
    } @else {
      <article class="box grow">
        <header>
          <span class="grow small"><span class="strong">{{ repo.person(author()).name }}</span>&ngsp;<span class="muted">{{ verb() }}&ngsp;<ox-time-ago [at]="at()" />{{ edited() ? ', changed since' : '' }}</span></span>
          @if (first()) { <p-tag severity="secondary" value="Author" /> }
          <span class="line buttons">
            @if (!locked()) { <ox-reaction-picker [reactions]="reactions()" (onReact)="react.emit($event)" /> }
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" ariaLabel="More for this comment" (onClick)="menu.toggle($event)" />
            <p-menu #menu [popup]="true" appendTo="body" [model]="items()" />
          </span>
        </header>
        @if (html()) { <ox-code-host-text [html]="html()" /> } @else { <p class="muted none">No text.</p> }
        <ox-reactions [reactions]="reactions()" (onReact)="react.emit($event)" />
      </article>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; gap: 0.75rem; }
      .box > header { min-height: 2.5rem; padding: 0.375rem 0.375rem 0.375rem 1rem; }
      .buttons { gap: 0; }
      ox-code-host-text, .none { padding: 0.875rem 1rem; }
      ox-reactions:not(:empty) { padding: 0 1rem 0.875rem; }
      @media (max-width: 40rem) { .face { display: none; } }
    `,
  ],
})
export class CommentView {
  protected readonly repo = inject(Repo);
  readonly key = input.required<string>();
  readonly author = input.required<string>();
  readonly at = input.required<string>();
  readonly html = input('');
  readonly verb = input('wrote');
  readonly reactions = input<readonly Reaction[]>([]);
  readonly edited = input(false);
  /** The text the talk began with: it cannot be deleted. */
  readonly first = input(false, { transform: booleanAttribute });
  readonly locked = input(false);
  readonly link = input('');
  readonly react = output<ReactionEvent>();
  readonly changed = output<string>();
  readonly quote = output<string>();
  readonly remove = output<void>();
  protected readonly editing = signal(false);
  protected readonly items = computed(() => [
    { label: 'Copy link', icon: 'pi pi-link', command: async () => this.repo.say((await copyText(this.link())) ? 'The link is copied' : 'Your browser does not let this page copy') },
    ...(this.locked() ? [] : [{ label: 'Quote', icon: 'pi pi-comment', command: () => this.quote.emit(this.html()) }]),
    { separator: true },
    { label: 'Change', icon: 'pi pi-pencil', command: () => this.editing.set(true) },
    ...(this.first() ? [] : [{ label: 'Delete', icon: 'pi pi-trash', command: () => this.remove.emit() }]),
  ]);
}
