import { Component, ElementRef, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { Book } from './book';
import { Desk } from './desk';
import { Editor } from './editor';
import { LOOK } from './look';
import { isoDay } from './words';

/** The end of a deal: for how much it is won and when, or why it is lost. */
@Component({
  selector: 'ox-crm-close',
  imports: [Button, DatePicker, Dialog, Editor, FormsModule, InputNumber, RadioButton],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="won() ? 'Won!' : 'Why is it lost?'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!deal()" (visibleChange)="desk.closing.set(null)" [focusOnShow]="won()" (onShow)="won() || start()">
      @if (deal(); as own) {
        <div class="stack">
          @if (won()) {
            <p><span class="strong">{{ own.title }}</span>{{ company() ? ' for ' + company() : '' }}. The people in it are customers from now on.</p>
            <div class="two">
              <div class="field"><label for="crm-won-value">For how much</label><p-inputnumber inputId="crm-won-value" fluid mode="currency" currency="EUR" locale="en" [maxFractionDigits]="0" [min]="0" [ngModel]="value()" (ngModelChange)="value.set($event ?? 0)" /></div>
              <div class="field"><label for="crm-won-day">Signed on</label><p-datepicker inputId="crm-won-day" fluid appendTo="body" dateFormat="d M yy" [maxDate]="last()" [ngModel]="day()" (ngModelChange)="$event && day.set($event)" /></div>
            </div>
          } @else {
            <div #reasons class="stack tight" role="radiogroup" aria-label="The reason">@for (own of desk.reasons(); track own) { <label class="line reason"><p-radiobutton name="crm-reason" [value]="own" [ngModel]="reason()" (ngModelChange)="reason.set($event)" />{{ own }}</label> }</div>
            <ox-crm-editor label="What can we learn from it?" placeholder="What can we learn from it?" [key]="'lost-' + own.id" />
          }
        </div>
      }
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.closing.set(null)" />
        <p-button [severity]="won() ? undefined : 'danger'" [label]="won() ? 'It is won' : 'It is lost'" [disabled]="!won() && !reason()" (onClick)="close()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; } .reason { min-height: 2rem; cursor: pointer; } .reason:hover { color: var(--p-primary-color); }`],
})
export class CloseDialog {
  protected readonly desk = inject(Desk);
  private readonly book = inject(Book);
  private readonly editor = viewChild(Editor);
  private readonly reasons = viewChild<ElementRef<HTMLElement>>('reasons');
  protected readonly won = computed(() => this.desk.closing()?.end === 'won');
  protected readonly deal = computed(() => this.book.deal(this.desk.closing()?.deal));
  protected readonly company = computed(() => this.book.company(this.deal()?.company)?.name);
  protected readonly value = linkedSignal(() => this.deal()?.value ?? 0);
  protected readonly day = linkedSignal<unknown, Date>({ source: () => this.desk.closing(), computation: () => new Date() });
  /** Until the end of today. */
  protected readonly last = computed(() => new Date(new Date(this.day()).setHours(23, 59, 59, 999)));
  protected readonly reason = linkedSignal<unknown, string | null>({ source: () => this.desk.closing(), computation: () => null });

  /** Begins at the first reason. */
  protected start(): void {
    this.reasons()?.nativeElement.querySelector('input')?.focus();
  }
  protected close(): void {
    const { id } = this.deal()!;
    const editor = this.editor();
    if (this.won()) this.book.win(id, this.value(), isoDay(this.day()));
    else {
      this.book.lose(id, this.reason()!, editor && !editor.empty() ? editor.html() : '');
      editor?.write('');
    }
    this.desk.closing.set(null);
  }
}
