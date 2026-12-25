import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { TONES, TONE_NAMES } from './colours';
import type { Tone } from './model';

/** Good, needs care, bad: chosen by its colour and its word. */
@Component({
  selector: 'ox-monitoring-tone',
  imports: [FormsModule, Select],
  template: `
    <p-select size="small" fluid appendTo="body" [ariaLabel]="label()" optionLabel="name" optionValue="id" [options]="$any(tones)" [ngModel]="tone()" (ngModelChange)="tone.set($event)">
      <ng-template #selectedItem let-one><span class="one"><i [style.background]="colourOf($any(one).id)"></i>{{ one.name }}</span></ng-template>
      <ng-template #item let-one><span class="one"><i [style.background]="colourOf($any(one).id)"></i>{{ one.name }}</span></ng-template>
    </p-select>
  `,
  styles: `
    :host { display: block; flex: none; width: 8.5rem; }
    .one { display: inline-flex; align-items: center; gap: 0.5rem; }
    i { flex: none; width: 0.75rem; height: 0.75rem; border-radius: 50%; }
  `,
})
export class ToneSelect {
  readonly tone = model.required<Tone>();
  readonly label = input.required<string>();
  protected readonly tones = TONE_NAMES;

  protected colourOf(tone: Tone): string {
    return tone === 'none' ? 'var(--p-surface-400)' : TONES[tone];
  }
}
