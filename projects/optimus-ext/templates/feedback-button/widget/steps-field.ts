import { Component, ElementRef, computed, inject, input, linkedSignal, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { LOOK } from './look';

/** Steps under each other. Enter begins the next one, Backspace in an empty one goes back. */
@Component({
  selector: 'ox-feedback-steps',
  imports: [Button, InputText],
  template: `
    <ol>
      @for (step of rows(); track $index) {
        <li class="line">
          <span class="number muted" aria-hidden="true">{{ $index + 1 }}</span>
          <input pInputText pSize="small" type="text" class="grow" [attr.aria-label]="'Step ' + ($index + 1)" [placeholder]="hints[$index] ?? ''" [value]="step" (input)="write($index, $any($event.target).value)" (keydown)="keys($event, $index)" />
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'Take step ' + ($index + 1) + ' away'" title="Take away" [disabled]="rows().length === 1 && !step" (onClick)="drop($index)" />
        </li>
      }
    </ol>
    <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a step" (onClick)="add(rows().length)" />
  `,
  styles: [LOOK, `:host { gap: 0.25rem; } ol { display: grid; gap: 0.375rem; } .number { width: 1rem; text-align: end; font-variant-numeric: tabular-nums; }`],
})
export class StepsField {
  readonly steps = input.required<readonly string[]>();
  readonly stepsChange = output<readonly string[]>();
  protected readonly hints = ['I open the bookings of today', 'I press Export'];
  protected readonly rows = linkedSignal(computed(() => (this.steps().length ? this.steps() : [''])));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private put(rows: readonly string[], focus?: number): void {
    this.rows.set(rows.length ? rows : ['']);
    this.stepsChange.emit(this.rows());
    if (focus !== undefined) setTimeout(() => this.host.nativeElement.querySelectorAll('input')[Math.max(0, focus)]?.focus());
  }
  protected write(at: number, text: string): void {
    this.put(this.rows().map((own, index) => (index === at ? text : own)));
  }
  protected add(at: number): void {
    this.put([...this.rows().slice(0, at), '', ...this.rows().slice(at)], at);
  }
  protected drop(at: number): void {
    this.put(this.rows().filter((_, index) => index !== at), at - 1);
  }
  protected keys(event: KeyboardEvent, at: number): void {
    if (event.key === 'Enter' && !event.isComposing) this.add(at + 1);
    else if (event.key === 'Backspace' && !this.rows()[at] && this.rows().length > 1) this.drop(at);
    else return;
    event.preventDefault();
  }
}
