import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { FORM_STYLES } from './form-styles';
import { PRESENCE, type Presence } from './model';
import { Places } from './places';
import { Timers } from './timers';
import { View } from './view';

const CLEARS = [
  { label: 'Do not clear', minutes: 0 },
  { label: 'In 30 minutes', minutes: 30 },
  { label: 'In 4 hours', minutes: 240 },
];

/** Whether you are there, and what you are doing. */
@Component({
  selector: 'ox-team-chat-status-form',
  imports: [ButtonModule, FormsModule, InputText, Select],
  template: `
    <form (ngSubmit)="save()">
      <div class="field"><label for="status-text">What are you doing?</label><input pInputText id="status-text" name="status" autocomplete="off" autofocus maxlength="60" [ngModel]="status()" (ngModelChange)="status.set($event)" /></div>
      <div class="ideas">
        @for (idea of ideas; track idea) {
          <p-button size="small" severity="secondary" [rounded]="true" [label]="idea" (onClick)="status.set(idea)" />
        }
      </div>
      <div class="switch"><label for="status-clear">Clear it</label><p-select inputId="status-clear" name="clears" size="small" appendTo="body" optionLabel="label" optionValue="minutes" [options]="clears" [ngModel]="clear()" (ngModelChange)="clear.set($event)" /></div>
      <div class="states" role="radiogroup" aria-label="Whether you are there">
        @for (state of states; track state) {
          <button type="button" role="radio" [attr.aria-checked]="presence() === state" (click)="presence.set(state)"><span class="dot" [class]="state"></span><span class="words"><span>{{ all[state].label }}</span><span class="hint">{{ all[state].hint }}</span></span>@if (presence() === state) {<i class="pi pi-check" aria-hidden="true"></i>}</button>
        }
      </div>
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" label="Save" /></div>
    </form>
  `,
  styles: [
    FORM_STYLES,
    `
      .ideas { display: flex; flex-wrap: wrap; gap: 0.375rem; margin-top: -0.5rem; }
      .states { display: grid; padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
      button[role] { display: flex; align-items: center; gap: 0.875rem; padding: 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
      button[role]:hover { background: var(--p-content-hover-background); }
      button[role]:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
      .words { display: grid; flex: 1; }
      .pi-check { color: var(--p-primary-color); }
      .dot { width: 0.75rem; height: 0.75rem; box-sizing: border-box; border-radius: 50%; }
      .online { background: var(--p-green-500); }
      .away { background: var(--p-orange-400); }
      .busy { background: var(--p-red-500); }
      .offline { border: 2px solid var(--p-text-muted-color); }
    `,
  ],
})
export class StatusForm {
  private readonly places = inject(Places);
  private readonly timers = inject(Timers);
  private readonly view = inject(View);
  readonly done = output<void>();
  protected readonly all = PRESENCE;
  protected readonly states = Object.keys(PRESENCE) as Presence[];
  protected readonly ideas = ['In a meeting', 'On my way', 'At lunch', 'On holiday'];
  protected readonly clears = CLEARS;
  protected readonly status = signal(this.places.me().status ?? '');
  protected readonly presence = signal(this.places.me().presence);
  protected readonly clear = signal(0);

  protected save(): void {
    const status = this.status().trim() || undefined;
    this.places.setMe({ status, presence: this.presence() });
    if (status && this.clear()) this.timers.after(this.clear() * 60_000, () => this.places.me().status === status && this.places.setMe({ status: undefined }));
    this.view.say('Status saved');
    this.done.emit();
  }
}
