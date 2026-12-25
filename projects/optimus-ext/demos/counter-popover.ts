import { Component, computed, signal } from '@angular/core';
import { type CounterItem, type CounterRule, type CounterValues, OxCounterPopover } from 'optimus-ext/counter-popover';

const COUNTERS: readonly CounterItem[] = [
  { key: 'adults', label: 'Adults', min: 1, max: 16 },
  { key: 'children', label: 'Children', min: 0, max: 8 },
  { key: 'rooms', label: 'Rooms', min: 1, max: 8 },
];

const plural = (count: number, one: string, other: string): string => `${count} ${count === 1 ? one : other}`;

/**
 * Basic
 * A button that says how many and opens a popover with a minus and a plus per counter; the page owns the values and the summary text.
 */
@Component({
  selector: 'ox-demo-counter-popover-basic',
  imports: [OxCounterPopover],
  template: `<ox-counter-popover [counters]="counters" [values]="values()" [summary]="summary()" label="Guests" icon="pi pi-users" (onChange)="values.set($event)" />`,
})
export class CounterPopoverBasicDemo {
  readonly counters = COUNTERS;
  readonly values = signal<CounterValues>({ adults: 2, children: 1, rooms: 1 });

  readonly summary = computed(() => {
    const v = this.values();
    return `${plural(v['adults'], 'adult', 'adults')} · ${plural(v['children'], 'child', 'children')} · ${plural(v['rooms'], 'room', 'rooms')}`;
  });
}

/**
 * Rule
 * `rule` keeps counters consistent with each other: here there are never more rooms than adults.
 */
@Component({
  selector: 'ox-demo-counter-popover-rule',
  imports: [OxCounterPopover],
  template: `<ox-counter-popover [counters]="counters" [values]="values()" [rule]="rule" summary="Rooms and adults" label="Guests" doneLabel="Close" (onChange)="values.set($event)" />`,
})
export class CounterPopoverRuleDemo {
  readonly counters = COUNTERS.filter((counter) => counter.key !== 'children');
  readonly values = signal<CounterValues>({ adults: 2, rooms: 2 });
  readonly rule: CounterRule = (values) => (values['rooms'] > values['adults'] ? { ...values, rooms: values['adults'] } : values);
}
