import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { LOOK } from './look';
import type { Options, Word } from './model';
import { ToneSelect } from './tone-select';

/** Words in place of numbers: 0 is “Down”. */
@Component({
  selector: 'ox-monitoring-words',
  imports: [Button, FormsModule, InputNumber, InputText, ToneSelect],
  template: `
    @for (own of options().words; track $index) {
      <div class="line">
        <p-inputnumber fluid size="small" [ariaLabel]="'Value ' + ($index + 1)" [ngModel]="own.value" (ngModelChange)="set($index, { value: $event ?? 0 })" />
        <input pInputText pSize="small" autocomplete="off" [attr.aria-label]="'Word for ' + own.value" [ngModel]="own.text" [ngModelOptions]="{ updateOn: 'blur' }" (ngModelChange)="set($index, { text: $event })" />
        <ox-monitoring-tone [label]="'What ' + own.text + ' means'" [tone]="own.tone" (toneChange)="set($index, { tone: $event })" />
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Remove ' + own.text" (onClick)="set($index, null)" />
      </div>
    }
    <div><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a word" (onClick)="add()" /></div>
  `,
  styles: [LOOK, `:host { display: grid; gap: 0.375rem; } .line { gap: 0.375rem; } p-inputnumber { width: 3rem; flex: none; } input { flex: 1; min-width: 0; } ox-monitoring-tone { width: 7.5rem; }`],
})
export class WordOptions {
  readonly options = input.required<Options>();
  readonly change = output<Partial<Options>>();

  protected set(at: number, patch: Partial<Word> | null): void {
    this.change.emit({ words: this.options().words.flatMap((own, one) => (one !== at ? [own] : patch ? [{ ...own, ...patch }] : [])) });
  }
  protected add(): void {
    const values = this.options().words.map(({ value }) => value);
    this.change.emit({ words: [...this.options().words, { value: values.length ? Math.max(...values) + 1 : 0, text: 'State', tone: 'good' }] });
  }
}
