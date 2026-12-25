import { Component, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { Desk } from './desk';
import { Finder, iconOf } from './finder';
import { Face } from './parts';
import { People } from './people';

interface Choice {
  readonly label: string;
  readonly words: string;
  readonly detail: string;
  readonly icon: string;
  readonly face?: string;
}
/** The search: plain words, with what they could become as you type, and what you looked for before. */
@Component({
  selector: 'ox-photos-search-box',
  imports: [AutoComplete, Face, FormsModule, IconField, InputIcon],
  template: `
    <form role="search" (ngSubmit)="go()">
      <p-iconfield>
        <p-inputicon class="pi pi-search" />
        <p-autocomplete #field name="words" fluid appendTo="body" ariaLabel="Search your photos" placeholder="Search people, places and dates" optionLabel="words" [autoOptionFocus]="false" [completeOnFocus]="true" [minQueryLength]="0" [delay]="120" [showEmptyMessage]="false" [suggestions]="choices()" (completeMethod)="look($event.query)" [ngModel]="text()" (ngModelChange)="type($event)" (onSelect)="choose($event.value)" (keydown.enter)="enter()">
          <ng-template #item let-own><span class="choice">@if (own.face) { <ox-photos-face class="small" [person]="own.face" /> } @else { <i [class]="own.icon" aria-hidden="true"></i> }<span>{{ own.label }}</span><small>{{ own.detail }}</small></span></ng-template>
        </p-autocomplete>
        @if (text()) { <button type="button" aria-label="Empty the search" (click)="clear()"><i class="pi pi-times" aria-hidden="true"></i></button> }
      </p-iconfield>
      <button type="submit" hidden></button>
    </form>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    p-iconfield { position: relative; display: block; }
    p-autocomplete { --p-inputtext-border-radius: 2rem; }
    button { position: absolute; inset: 0 0.375rem 0 auto; display: grid; place-content: center; width: 2rem; padding: 0; border: 0; background: none; color: var(--p-text-muted-color); cursor: pointer; }
    button[hidden] { display: none; }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -4px; border-radius: 1rem; }
    .choice { display: flex; align-items: center; gap: 0.625rem; width: 100%; min-width: 0; }
    .choice > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .choice i { flex: none; width: 1.5rem; text-align: center; color: var(--p-text-muted-color); }
    .choice small { color: var(--p-text-muted-color); font-size: 0.8125rem; }
  `,
})
export class SearchBox {
  private readonly desk = inject(Desk);
  private readonly finder = inject(Finder);
  private readonly people = inject(People);
  private readonly field = viewChild.required<AutoComplete>('field');
  /** The page may have been given other words: a place that was pressed, or a clue that was taken away. */
  protected readonly text = linkedSignal(() => this.finder.words());
  /** What the field wants suggestions for. */
  private readonly asked = signal<{ readonly words: string } | null>(null);
  protected readonly choices = computed<Choice[]>(() => {
    const asked = this.asked()?.words;
    // What was just searched for needs no more suggestions: they would come late and cover what was found.
    if (asked === undefined || (asked && asked.trim() === this.finder.words())) return [];
    if (!asked.trim()) return this.finder.recent().map((words) => ({ label: words, words, detail: '', icon: 'pi pi-history' }));
    return this.finder.suggest(asked).map((own) => ({ ...own, icon: iconOf(own.kind), face: own.kind === 'person' ? this.people.all().find(({ name }) => name === own.label)?.id : undefined }));
  });
  focus(): void {
    this.field().inputEL?.nativeElement.focus();
  }
  protected look(words: string): void {
    this.asked.set({ words });
  }
  /** While choosing, the field holds a whole choice for a moment. */
  protected type(value: string | Choice | null): void {
    this.text.set(typeof value === 'object' ? (value?.words ?? '') : value);
  }
  protected choose(own: Choice): void {
    this.text.set(own.words);
    this.finder.search(own.words);
  }
  /** Enter searches for what is typed, unless a choice is lit up: then it takes that one. */
  protected enter(): void {
    if (this.field().focusedOptionIndex() < 0) this.go();
  }
  protected go(): void {
    this.field().hide();
    if (this.text().trim()) this.finder.search(this.text());
  }
  protected clear(): void {
    this.text.set('');
    if (this.desk.place().page === 'search') this.desk.search('');
    this.focus();
  }
}
