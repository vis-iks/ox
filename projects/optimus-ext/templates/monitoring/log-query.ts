import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxItemPicker, type PickerItem } from 'optimus-ext/item-picker';
import { type LogQuery, parseLog } from './language';
import type { Trouble } from './model';
import { QueryText } from './query-text';
import { MACHINE_NAMES, SERVICES } from './story';

const LEVELS: readonly PickerItem[] = [{ id: 'error', label: 'Errors', icon: 'pi pi-times-circle' }, { id: 'warn', label: 'Warnings', icon: 'pi pi-exclamation-triangle' }, { id: 'info', label: 'Info', icon: 'pi pi-info-circle' }, { id: 'debug', label: 'Debug', icon: 'pi pi-code' }];
const PICKS = [
  { label: 'service', name: 'Service', items: SERVICES.map((id) => ({ id, label: id })) },
  { label: 'level', name: 'Level', items: LEVELS },
  { label: 'machine', name: 'Machine', items: MACHINE_NAMES.map((id) => ({ id, label: id })) },
] as const;

/** Writes a question to the log again, with other values for one label. */
function withLabel({ matchers, words }: LogQuery, label: string, values: readonly string[]): string {
  const others = matchers.filter((own) => own.label !== label);
  const all = values.length ? [...others, { label, op: values.length > 1 ? '=~' : '=', value: values.join('|') }] : others;
  return logText(all.map((own) => `${own.label}${own.op}"${own.value}"`), words);
}
const logText = (labels: readonly string[], words: LogQuery['words']): string => [`{${labels.join(', ')}}`, ...words.map(({ has, text }) => `${has ? '|=' : '!='} "${text}"`)].join(' ');

/** A question to the log: choose from lists, or write it. Both show the same. */
@Component({
  selector: 'ox-monitoring-log-query',
  imports: [FormsModule, IconField, InputIcon, InputText, OxItemPicker, QueryText],
  template: `
    <ox-monitoring-query-text kind="logs" label="Query to the log" [placeholder]="'{service=&quot;payments&quot;} |= &quot;timeout&quot;'" [text]="text()" [variables]="variables()" [trouble]="trouble()" (textChange)="textChange.emit($event)" />
    @if (read(); as own) {
      <div class="picks">
        @for (pick of picks(); track pick.label) { <ox-item-picker [icon]="null" [label]="pick.name + (pick.chosen.length ? ': ' + pick.chosen.join(', ') : '')" [multiple]="true" [searchable]="pick.items.length > 8" [items]="pick.items" [selected]="pick.chosen" (selectedChange)="choose(pick.label, $event)" /> }
        <p-iconfield><p-inputicon class="pi pi-search" /><input pInputText pSize="small" type="search" placeholder="With this in it" aria-label="With this in it" [ngModel]="words()" [ngModelOptions]="{ updateOn: 'blur' }" (ngModelChange)="search($event)" (keydown.enter)="$any($event.target).blur()" /></p-iconfield>
      </div>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.625rem; min-width: 0; }
    .picks { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    p-iconfield { flex: 0 1 14rem; }
    p-iconfield input { width: 100%; }
  `,
})
export class LogQueryEditor {
  readonly text = input.required<string>();
  readonly variables = input<readonly string[]>([]);
  readonly trouble = input<Trouble | null>(null);
  readonly textChange = output<string>();
  protected readonly read = computed<LogQuery | null>(() => {
    try {
      return parseLog(this.text());
    } catch {
      return null;
    }
  });
  protected readonly picks = computed(() => PICKS.map((pick) => ({ ...pick, chosen: this.read()?.matchers.filter(({ label, op }) => label === pick.label && (op === '=' || op === '=~')).flatMap(({ value }) => value.split('|')).filter(Boolean) ?? [] })));
  protected readonly words = computed(() => this.read()?.words.find(({ has }) => has)?.text ?? '');

  protected choose(label: string, values: readonly string[]): void {
    this.textChange.emit(withLabel(this.read()!, label, values));
  }
  protected search(text: string): void {
    const own = this.read()!;
    const words = own.words.filter(({ text: was, has }) => !(has && was === this.words()));
    this.textChange.emit(logText(own.matchers.map(({ label, op, value }) => `${label}${op}"${value}"`), [...(text.trim() ? [{ has: true, text: text.trim().replace(/"/g, '') }] : []), ...words]));
  }
}
