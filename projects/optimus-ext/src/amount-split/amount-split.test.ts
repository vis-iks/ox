import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxAmountSplit, OxAmountSplitParty } from './amount-split';
import { type AmountSplit, settleUp, splitAmount, splitAs, splitLeft } from './amount-split-model';

const PEOPLE = [{ id: 'ada', name: 'Ada' }, { id: 'ben', name: 'Ben' }, { id: 'cas', name: 'Cas' }];
const EVEN: AmountSplit = { way: 'even', parts: { ada: 1, ben: 1, cas: 1 } };
const sum = (parts: Readonly<Record<string, number>>): number => Math.round(Object.values(parts).reduce((all, one) => all + one, 0) * 100) / 100;

@Component({
  imports: [FormsModule, OxAmountSplit, OxAmountSplitParty],
  template: `<ox-amount-split currency="EUR" locale="en" [amount]="amount()" [parties]="people" [(ngModel)]="split"><ng-template oxAmountSplitParty let-party let-included="included">{{ party.name }}{{ included ? '' : ', out' }}</ng-template></ox-amount-split>`,
})
class Host {
  readonly amount = signal(100);
  readonly people = PEOPLE;
  split: AmountSplit | null = null;
}

describe('dividing an amount', () => {
  it('always adds up to the amount, to the cent', () => {
    expect(splitAmount(100, EVEN)).toEqual({ ada: 33.34, ben: 33.33, cas: 33.33 });
    for (const amount of [0.01, 0.05, 9.99, 86.4, 1234.56]) expect(sum(splitAmount(amount, EVEN))).toBe(amount);
    expect(sum(splitAmount(-10, EVEN))).toBe(-10);
  });

  it('knows currencies without cents', () => {
    expect(splitAmount(1000, EVEN, 0)).toEqual({ ada: 334, ben: 333, cas: 333 });
  });

  it('divides by shares, and leaves out who has none', () => {
    expect(splitAmount(90, { way: 'shares', parts: { ada: 2, ben: 1, cas: 0 } })).toEqual({ ada: 60, ben: 30 });
  });

  it('says what is left of exact amounts, and what is too much', () => {
    expect(splitLeft(50, { way: 'amounts', parts: { ada: 20.1, ben: 10 } })).toBe(19.9);
    expect(splitLeft(50, { way: 'amounts', parts: { ada: 60 } })).toBe(-10);
    expect(splitLeft(50, { way: 'even', parts: {} })).toBe(50);
  });

  it('keeps the amounts and the people when it turns to another way', () => {
    expect(splitAs('amounts', 100, EVEN)).toEqual({ way: 'amounts', parts: { ada: 33.34, ben: 33.33, cas: 33.33 } });
    expect(splitAs('even', 100, { way: 'amounts', parts: { ada: 80, ben: 20, cas: 0 } })).toEqual({ way: 'even', parts: { ada: 1, ben: 1, cas: 0 } });
  });

  it('settles up in as few payments as it can', () => {
    expect(settleUp({ ada: 60, ben: -40, cas: -20 })).toEqual([{ from: 'ben', to: 'ada', amount: 40 }, { from: 'cas', to: 'ada', amount: 20 }]);
    expect(settleUp({ ada: 0, ben: 0.001 })).toEqual([]);
    expect(settleUp({ a: 10, b: 10, c: -5, d: -15 })).toHaveLength(3);
  });
});

describe('OxAmountSplit', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function open(split: AmountSplit | null = null) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.split = split;
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const parts = () => [...host.querySelectorAll('.ox-amount-split-part')].map((part) => part.textContent);
    const turn = async (way: string) => { fixture.debugElement.query(By.directive(SelectButton)).triggerEventHandler('ngModelChange', way); await fixture.whenStable(); };
    return { fixture, host, parts, turn, foot: () => host.querySelector('[role=status]')!.textContent };
  }

  it('has everybody in to begin with, and follows the amount', async () => {
    const { fixture, parts, foot } = await open();
    expect(parts()).toEqual(['€33.34', '€33.33', '€33.33']);
    expect(foot()).toBe('About €33.33 each, for 3');
    fixture.componentInstance.amount.set(30);
    await fixture.whenStable();
    expect(parts()).toEqual(['€10.00', '€10.00', '€10.00']);
    expect(foot()).toBe('€10.00 each, for 3');
  });

  it('leaves somebody out with their checkbox, and tells the form', async () => {
    const { fixture, host, parts } = await open();
    host.querySelectorAll<HTMLInputElement>('input[type=checkbox]')[1].click();
    await fixture.whenStable();
    expect(parts()).toEqual(['€50.00', '€0.00', '€50.00']);
    expect(fixture.componentInstance.split).toEqual({ way: 'even', parts: { ada: 1, ben: 0, cas: 1 } });
    expect(host.querySelectorAll('label')[1].textContent!.trim()).toBe('Ben, out');
  });

  it('says what is still to divide between exact amounts', async () => {
    const { fixture, turn, foot } = await open();
    await turn('amounts');
    expect(foot()).toBe('All of it is divided');
    fixture.debugElement.queryAll(By.directive(InputNumber))[0].triggerEventHandler('onInput', { value: 20 });
    await fixture.whenStable();
    expect(foot()).toBe('€13.34 still to divide');
  });

  it('names every field', async () => {
    const { host, turn } = await open();
    await turn('shares');
    expect([...host.querySelectorAll('p-inputnumber input')].map((field) => field.getAttribute('aria-label'))).toEqual(['Shares of Ada', 'Shares of Ben', 'Shares of Cas']);
  });
});
