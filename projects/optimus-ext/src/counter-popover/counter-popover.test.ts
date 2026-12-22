import { TestBed } from '@angular/core/testing';
import { type CounterItem, type CounterRule, stepCounter } from './counter-popover-model';
import { OxCounterPopover } from './counter-popover';

const items: CounterItem[] = [
  { key: 'adults', label: 'Adults', min: 1, max: 4 },
  { key: 'rooms', label: 'Rooms', min: 1, max: 3 },
];
const rule: CounterRule = (values) => ({ ...values, rooms: Math.min(values['rooms'], values['adults']) });

describe('stepCounter', () => {
  it('stays within the limits and returns the same object when nothing changes', () => {
    const values = { adults: 4, rooms: 1 };
    expect(stepCounter(items, values, 'adults', 1)).toBe(values);
    expect(stepCounter(items, { adults: 2, rooms: 1 }, 'adults', 1)).toEqual({ adults: 3, rooms: 1 });
    expect(stepCounter(items, { adults: 1, rooms: 1 }, 'rooms', -1)).toEqual({ adults: 1, rooms: 1 });
  });

  it('applies the rule after the step', () => {
    expect(stepCounter(items, { adults: 2, rooms: 2 }, 'adults', -1, rule)).toEqual({ adults: 1, rooms: 1 });
  });
});

describe('OxCounterPopover', () => {
  function render(inputs: Record<string, unknown>) {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(OxCounterPopover);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture;
  }
  const open = async (fixture: ReturnType<typeof render>) => {
    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const rows = () => Array.from(document.querySelectorAll<HTMLElement>('.ox-counter-popover-row'));

  afterEach(() => document.querySelectorAll('.p-popover').forEach((el) => el.remove()));

  it('says the summary on the button and names it with the label', () => {
    const fixture = render({ counters: items, values: { adults: 2, rooms: 1 }, summary: '2 adults', label: 'Guests' });
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toContain('2 adults');
    expect(button.getAttribute('aria-label')).toBe('Guests: 2 adults');
  });

  it('opens a popover with a row per counter and emits the stepped values', async () => {
    const fixture = render({ counters: items, values: { adults: 2, rooms: 2 }, rule });
    const changes: unknown[] = [];
    fixture.componentInstance.onChange.subscribe((v) => changes.push(v));
    await open(fixture);
    expect(rows()).toHaveLength(2);
    const buttons = rows()[0].querySelectorAll('button');
    expect(buttons[0].getAttribute('aria-label')).toBe('Fewer Adults');
    expect(buttons[1].getAttribute('aria-label')).toBe('More Adults');
    expect(rows()[0].querySelector('output')?.textContent).toBe('2');
    buttons[0].click();
    expect(changes).toEqual([{ adults: 1, rooms: 1 }]);
  });

  it('disables a step at its limit', async () => {
    const fixture = render({ counters: items, values: { adults: 1, rooms: 3 } });
    await open(fixture);
    expect((rows()[0].querySelectorAll('button')[0] as HTMLButtonElement).disabled).toBe(true);
    expect((rows()[1].querySelectorAll('button')[1] as HTMLButtonElement).disabled).toBe(true);
  });
});
