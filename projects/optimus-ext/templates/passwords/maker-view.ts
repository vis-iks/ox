import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Slider } from '@openng/optimus-ui/slider';
import { Clip } from './clip';
import { Letters } from './letters';
import { LOOK } from './look';
import { Maker, type Way } from './maker';
import type { NameWish, PasswordWish, PhraseWish } from './making';
import { StrengthBar } from './strength-bar';
import { newId } from './words';

const WAYS: readonly { readonly id: Way; readonly name: string }[] = [{ id: 'password', name: 'Password' }, { id: 'phrase', name: 'Words' }, { id: 'name', name: 'User name' }];
const SETS = [{ id: 'upper', name: 'A–Z' }, { id: 'lower', name: 'a–z' }, { id: 'digits', name: '0–9' }, { id: 'signs', name: '!@#' }] as const;
const BETWEEN = [{ value: '-', label: 'Dash' }, { value: '.', label: 'Dot' }, { value: '_', label: 'Underscore' }, { value: ' ', label: 'Space' }, { value: '', label: 'Nothing' }];
const NAMES = [{ value: 'words', label: 'Two words' }, { value: 'plus', label: 'Your address with a plus' }, { value: 'domain', label: 'Anything at your own domain' }];

/** Makes a password, a phrase or a user name, from the browser's own chance. On its own page, and inside the fields that need one. */
@Component({
  selector: 'ox-passwords-maker',
  imports: [Button, Checkbox, FormsModule, InputNumber, InputText, Letters, Select, SelectButton, Slider, StrengthBar],
  template: `
    <div class="result" aria-live="polite"><ox-passwords-letters [text]="made()" /></div>
    @if (way() !== 'name') { <ox-passwords-strength [password]="made()" /> }
    <div class="line wrap">
      @if (use()) { <p-button size="small" [label]="use()!" (onClick)="take()" /> }
      @else { <p-button size="small" icon="pi pi-copy" label="Copy" (onClick)="copy()" /> }
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-refresh" label="Another" (onClick)="again()" />
      @if (use()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-copy" label="Copy" (onClick)="copy()" /> }
    </div>
    @if (ways().length > 1) { <p-selectbutton size="small" optionLabel="name" optionValue="id" [allowEmpty]="false" [attr.aria-label]="'What to make'" [options]="$any(shownWays())" [ngModel]="way()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="way.set($event)" /> }
    @switch (way()) {
      @case ('password') {
        @let wish = maker.password();
        <div class="field"><label [for]="key + 'length'">Length</label><span class="line slide"><p-slider class="grow" [min]="maker.shortest()" [max]="64" [ariaLabel]="'Length'" [ngModel]="wish.length" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ length: $event })" /><p-inputnumber size="small" [inputId]="key + 'length'" [min]="maker.shortest()" [max]="128" [ngModel]="wish.length" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ length: $event ?? maker.shortest() })" /></span></div>
        <div class="line wrap sets" role="group" aria-label="What is in it">@for (own of sets; track own.id) { <span class="line"><p-checkbox [binary]="true" [inputId]="key + own.id" [disabled]="only() === own.id" [ngModel]="wish[own.id]" [ngModelOptions]="{ standalone: true }" (ngModelChange)="turn(own.id, $event)" /><label class="code" [for]="key + own.id">{{ own.name }}</label></span> }</div>
        <div class="two">
          <div class="field"><label [for]="key + 'least-digits'">Digits, at least</label><p-inputnumber fluid size="small" [inputId]="key + 'least-digits'" [showButtons]="true" [min]="1" [max]="9" [disabled]="!wish.digits" [ngModel]="wish.leastDigits" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ leastDigits: $event ?? 1 })" /></div>
          <div class="field"><label [for]="key + 'least-signs'">Signs, at least</label><p-inputnumber fluid size="small" [inputId]="key + 'least-signs'" [showButtons]="true" [min]="1" [max]="9" [disabled]="!wish.signs" [ngModel]="wish.leastSigns" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ leastSigns: $event ?? 1 })" /></div>
        </div>
        <span class="line"><p-checkbox [binary]="true" [inputId]="key + 'clear'" [ngModel]="wish.clear" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ clear: $event })" /><label [for]="key + 'clear'">Without 0, O, 1, l and I</label></span>
      }
      @case ('phrase') {
        @let wish = maker.phrase();
        <div class="field"><label [for]="key + 'words'">Words</label><span class="line slide"><p-slider class="grow" [min]="3" [max]="12" [ariaLabel]="'Words'" [ngModel]="wish.words" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setPhrase({ words: $event })" /><p-inputnumber size="small" [inputId]="key + 'words'" [min]="3" [max]="20" [ngModel]="wish.words" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setPhrase({ words: $event ?? 3 })" /></span></div>
        <div class="field"><label [for]="key + 'between'">Between the words</label><p-select fluid size="small" appendTo="body" [inputId]="key + 'between'" [options]="between" [ngModel]="wish.between" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setPhrase({ between: $event })" optionLabel="label" optionValue="value" /></div>
        <span class="line"><p-checkbox [binary]="true" [inputId]="key + 'capital'" [ngModel]="wish.capital" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setPhrase({ capital: $event })" /><label [for]="key + 'capital'">Begin each with a capital</label></span>
        <span class="line"><p-checkbox [binary]="true" [inputId]="key + 'digit'" [ngModel]="wish.digit" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setPhrase({ digit: $event })" /><label [for]="key + 'digit'">Put a digit behind one of them</label></span>
      }
      @case ('name') {
        @let wish = maker.name();
        <div class="field"><label [for]="key + 'way'">Kind</label><p-select fluid size="small" appendTo="body" [inputId]="key + 'way'" [options]="names" [ngModel]="wish.way" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setName({ way: $event })" optionLabel="label" optionValue="value" /></div>
        @switch (wish.way) {
          @case ('words') {
            <span class="line"><p-checkbox [binary]="true" [inputId]="key + 'name-capital'" [ngModel]="wish.capital" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setName({ capital: $event })" /><label [for]="key + 'name-capital'">Begin each with a capital</label></span>
            <span class="line"><p-checkbox [binary]="true" [inputId]="key + 'name-digit'" [ngModel]="wish.digit" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setName({ digit: $event })" /><label [for]="key + 'name-digit'">Four digits behind them</label></span>
          }
          @case ('plus') { <div class="field"><label [for]="key + 'email'">Your address</label><input pInputText fluid pSize="small" type="email" autocomplete="off" [id]="key + 'email'" [ngModel]="wish.email" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setName({ email: $event })" /><span class="muted small">Mail to it reaches you as always, and you see who passed it on.</span></div> }
          @case ('domain') { <div class="field"><label [for]="key + 'domain'">Your domain</label><input pInputText fluid pSize="small" autocomplete="off" [id]="key + 'domain'" [ngModel]="wish.domain" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setName({ domain: $event })" /><span class="muted small">For a domain where you receive everything, whatever is before the @.</span></div> }
        }
      }
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.875rem; }
    .result { display: grid; align-items: center; box-sizing: border-box; min-height: 4rem; padding: 0.75rem 1rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); font-size: 1.125rem; line-height: 1.5; }
    .slide { gap: 1.25rem; padding-inline-start: 0.5rem; }
    .slide p-inputnumber { --width: 4rem; }
    .slide ::ng-deep input { width: 4rem; }
    .sets { gap: 0.5rem 1.25rem; }
    label { font-size: 0.875rem; }
  `],
})
export class MakerView {
  protected readonly maker = inject(Maker);
  private readonly clip = inject(Clip);
  /** What it can make here; the first one is shown first. */
  readonly ways = input<readonly Way[]>(['password', 'phrase', 'name']);
  /** The words on the button that takes it over into a field; without them the button copies. */
  readonly use = input<string | null>(null);
  readonly used = output<string>();
  protected readonly key = `${newId('make')}-`;
  protected readonly sets = SETS;
  protected readonly between = BETWEEN;
  protected readonly names = NAMES;
  protected readonly way = linkedSignal(() => this.ways()[0]);
  protected readonly shownWays = computed(() => WAYS.filter(({ id }) => this.ways().includes(id)));
  /** A new one whenever a wish changes. */
  protected readonly made = linkedSignal(() => this.maker.make(this.way()));
  /** The last set that is on has to stay on. */
  protected readonly only = computed(() => {
    const on = SETS.filter(({ id }) => this.maker.password()[id]);
    return on.length === 1 ? on[0].id : null;
  });

  protected again(): void {
    this.made.set(this.maker.make(this.way()));
  }
  protected copy(): void {
    this.maker.remember(this.made());
    void this.clip.copy(this.made(), this.way() === 'name' ? 'User name' : 'Password', this.way() !== 'name');
  }
  protected take(): void {
    this.maker.remember(this.made());
    this.used.emit(this.made());
  }

  protected turn(id: (typeof SETS)[number]['id'], on: boolean): void {
    this.set({ [id]: on });
  }
  protected set(patch: Partial<PasswordWish>): void {
    this.maker.password.update((own) => ({ ...own, ...patch }));
    // Three digits and three signs do not fit in five places.
    if (this.maker.password().length < this.maker.shortest()) this.maker.password.update((own) => ({ ...own, length: this.maker.shortest() }));
  }
  protected setPhrase(patch: Partial<PhraseWish>): void {
    this.maker.phrase.update((own) => ({ ...own, ...patch }));
  }
  protected setName(patch: Partial<NameWish>): void {
    this.maker.name.update((own) => ({ ...own, ...patch }));
  }
}
