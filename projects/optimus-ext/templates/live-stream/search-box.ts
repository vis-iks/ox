import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Channels } from './channels';
import { Count, Face, Tool } from './parts';
import { cover } from './pictures';
import { View } from './view';

interface Hint {
  readonly key: string;
  readonly kind: 'word' | 'channel' | 'category';
  readonly label: string;
  readonly note?: string;
  readonly viewers?: number;
  readonly picture?: string;
  readonly run: () => void;
}

/** Search with suggestions: what you looked for before, then channels and categories. */
@Component({
  selector: 'ox-live-stream-search',
  imports: [Count, Face, FormsModule, IconField, InputIcon, InputText, Tool],
  template: `
    <p-iconfield>
      <p-inputicon class="pi pi-search" />
      <input #field pInputText role="combobox" aria-label="Search" aria-autocomplete="list" aria-controls="live-search-hints" autocomplete="off" placeholder="Search" [attr.aria-expanded]="shown()" [attr.aria-activedescendant]="active() >= 0 ? 'live-search-' + active() : null" [ngModel]="words()" (ngModelChange)="words.set($event); active.set(-1); open.set(true)" (focus)="open.set(true)" (click)="open.set(true)" (blur)="open.set(false)" (keydown)="keys($event)" />
      @if (words()) { <p-inputicon class="pi pi-times clear" (mousedown)="$event.preventDefault(); words.set('')" /> }
    </p-iconfield>
    @if (shown()) {
      <ul id="live-search-hints" role="listbox" aria-label="Suggestions" (mousedown)="$event.preventDefault()">
        @for (hint of hints(); track hint.key; let i = $index) {
          <li role="option" [id]="'live-search-' + i" [attr.aria-selected]="i === active()" (click)="take(hint)" (mouseenter)="active.set(i)">
            @switch (hint.kind) {
              @case ('channel') { <ox-live-stream-face [name]="hint.label" size="1.75rem" /> }
              @case ('category') { <img [src]="hint.picture" alt="" /> }
              @default { <i [class]="hint.note === 'Before' ? 'pi pi-history' : 'pi pi-search'" aria-hidden="true"></i> }
            }
            <span class="label">{{ hint.label }}</span>
            @if (hint.viewers) { <ox-live-stream-count [viewers]="hint.viewers" /> } @else if (hint.kind === 'word' && hint.note === 'Before') {
              <ox-live-stream-tool icon="pi pi-times" [label]="'Forget ' + hint.label" (click)="forget($event, hint.label)" />
            } @else if (hint.note) { <span class="note">{{ hint.note }}</span> }
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { position: relative; display: block; min-width: 0; }
    p-iconfield, input { display: block; width: 100%; box-sizing: border-box; }
    .clear { cursor: pointer; }
    ul { position: absolute; z-index: 20; top: calc(100% + 0.25rem); inset-inline: 0; margin: 0; padding: var(--p-list-padding, 0.25rem); border: 1px solid var(--p-overlay-popover-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); list-style: none; }
    li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.5rem; padding: 0.25rem 0.625rem; border-radius: var(--p-list-option-border-radius, 4px); cursor: pointer; }
    li[aria-selected='true'] { background: var(--p-content-hover-background); }
    li > i { width: 1.75rem; color: var(--p-text-muted-color); text-align: center; }
    img { width: 1.75rem; height: 2.25rem; border-radius: 4px; object-fit: cover; }
    .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .note { color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class SearchBox {
  private readonly channels = inject(Channels);
  private readonly view = inject(View);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  readonly words = signal('');
  protected readonly open = signal(false);
  protected readonly active = signal(-1);
  protected readonly shown = computed(() => this.open() && this.hints().length > 0);
  protected readonly hints = computed<readonly Hint[]>(() => {
    const words = this.words().trim();
    const search = (text: string, note?: string): Hint => ({ key: `w-${text}`, kind: 'word', label: text, note, run: () => this.search(text) });
    if (!words) return this.channels.searched().map((text) => search(text, 'Before'));
    const found = this.channels.find(words);
    return [
      search(words),
      ...found.channels.slice(0, 4).map((channel): Hint => ({ key: channel.id, kind: 'channel', label: channel.name, viewers: channel.viewers, note: 'Not live', run: () => this.view.channel(channel.id) })),
      ...found.categories.slice(0, 3).map((category): Hint => ({ key: `c-${category.id}`, kind: 'category', label: category.name, note: 'Category', picture: cover(category.scene, category.hue), run: () => this.view.go({ page: 'category', id: category.id }) })),
    ];
  });

  focus(): void {
    this.field().nativeElement.focus();
  }

  protected keys(event: KeyboardEvent): void {
    const count = this.hints().length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.open.set(true);
      if (count) this.active.update((now) => (now + (event.key === 'ArrowDown' ? 1 : now < 0 ? 0 : -1) + count) % count);
    } else if (event.key === 'Enter') {
      const hint = this.hints()[this.active()];
      if (hint) this.take(hint);
      else if (this.words().trim()) this.search(this.words().trim());
    } else if (event.key === 'Escape') {
      if (this.open()) this.open.set(false);
      else this.words.set('');
    }
  }

  protected take(hint: Hint): void {
    if (hint.kind !== 'word') this.words.set('');
    hint.run();
    this.leave();
  }

  protected forget(event: Event, words: string): void {
    event.stopPropagation();
    this.channels.searched.update((all) => all.filter((own) => own !== words));
  }

  private search(words: string): void {
    this.words.set(words);
    this.channels.remember(words);
    this.view.go({ page: 'search', words });
    this.leave();
  }

  private leave(): void {
    this.open.set(false);
    this.active.set(-1);
    this.field().nativeElement.blur();
  }
}
