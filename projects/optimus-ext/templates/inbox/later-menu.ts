import { Component, booleanAttribute, computed, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Popover } from '@openng/optimus-ui/popover';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { moments, when } from './types';

/** When should it come back, or go out: a few moments, or a date and time of your own. */
@Component({
  selector: 'ox-inbox-later',
  imports: [Button, DatePicker, FormsModule, OxFocusBack, Popover, Tooltip],
  template: `
    <p-button size="small" severity="secondary" [text]="true" [icon]="icon()" [label]="iconOnly() ? undefined : label()" [ariaLabel]="label()" [pTooltip]="iconOnly() ? label() : undefined" tooltipPosition="top" (onClick)="toggle($event)" />
    <p-popover #panel appendTo="body" [ariaLabel]="label()">
      @if (own()) {
        <p-datepicker [inline]="true" [showTime]="true" [stepMinute]="5" [minDate]="now" [(ngModel)]="date" />
        <div class="end">
          <p-button size="small" severity="secondary" [text]="true" label="Back" (onClick)="own.set(false)" />
          <p-button size="small" [label]="'Pick ' + short(date().getTime())" (onClick)="pick(date().getTime())" />
        </div>
      } @else {
        <div class="moments">
          @for (moment of list(); track moment.id) {
            <button type="button" (click)="pick(moment.at)"><span>{{ moment.label }}</span><span class="at">{{ short(moment.at) }}</span></button>
          }
          <button type="button" (click)="own.set(true)"><span>Pick a date and time</span><i class="pi pi-calendar at" aria-hidden="true"></i></button>
        </div>
      }
    </p-popover>
  `,
  styles: `
    :host { display: inline-flex; }
    .moments { display: grid; min-width: 17rem; margin: -0.5rem; }
    .moments button { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; padding: 0.5rem 0.75rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .moments button:is(:hover, :focus-visible) { outline: none; background: var(--p-content-hover-background); }
    .at { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .end { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem; }
  `,
})
export class LaterMenu {
  readonly label = input('Later');
  readonly icon = input('pi pi-clock');
  readonly iconOnly = input(false, { transform: booleanAttribute });
  readonly onPick = output<number>();
  protected readonly short = when;
  protected readonly now = new Date();
  protected readonly own = signal(false);
  protected readonly date = signal(new Date(moments()[0].at));
  protected readonly list = computed(() => moments());
  private readonly panel = viewChild.required<Popover>('panel');

  /** Opens it at the button, or at an element of your own. */
  toggle(event: Event, target?: HTMLElement): void {
    this.own.set(false);
    this.panel().toggle(event, target);
  }

  protected pick(at: number): void {
    this.panel().hide();
    this.onPick.emit(at);
  }
}
