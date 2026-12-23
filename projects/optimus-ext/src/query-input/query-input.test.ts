import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { EMPTY_QUERY, type Query, type QueryField, formatQuery, parseQuery } from 'optimus-ext/query';
import { OxQueryChip, OxQueryInput, OxQuerySuggestion } from './query-input';
import { endsWithTerm, isBalanced, lastWord, queryChipParts, queryChips, querySuggestions } from './query-input-model';

const FIELDS: readonly QueryField<never>[] = [
  { key: 'status', label: 'Status', type: 'enum', options: ['open', 'review', 'done'], value: () => '' },
  { key: 'assignee', label: 'Assignee', type: 'text', values: ['robin', 'sam', 'Ana Popescu'], value: () => '' },
];

describe('query input model', () => {
  it('finds the word being typed, outside quotes and parentheses', () => {
    expect(lastWord('status:open pri')).toEqual({ start: 12, word: 'pri' });
    expect(lastWord('"two words" x')).toEqual({ start: 12, word: 'x' });
    expect(lastWord('(a:b OR c').word).toBe('c');
    expect(isBalanced('(a OR b')).toBe(false);
    expect(isBalanced('"a b" c')).toBe(true);
  });

  it('suggests field names, then their values, quoting those with spaces', () => {
    expect(querySuggestions('', FIELDS).map((s) => s.insert)).toEqual(['status:', 'assignee:']);
    expect(querySuggestions('-sta', FIELDS).map((s) => s.insert)).toEqual(['-status:']);
    expect(querySuggestions('status:re', FIELDS).map((s) => [s.insert, s.complete])).toEqual([['status:review', true]]);
    expect(querySuggestions('assignee:pop', FIELDS).map((s) => s.insert)).toEqual(['assignee:"Ana Popescu"']);
    expect(querySuggestions('has:', FIELDS).map((s) => s.insert)).toEqual(['has:status', 'has:assignee']);
    expect(querySuggestions('status:open', FIELDS)).toEqual([]);
    expect(querySuggestions('status:open', FIELDS)).toEqual([]);
    expect(querySuggestions('free', FIELDS)).toEqual([]);
  });

  it("cuts a chip's text into fields, operators and values, and loses nothing", () => {
    const text = '-status:"in review" OR (label:x)';
    expect(queryChipParts(text).map((part) => part.text).join('')).toBe(text);
    expect(queryChipParts('-status:"in review"')).toEqual([{ kind: 'field', text: '-status:' }, { kind: 'value', text: '"in review"' }]);
    expect(queryChipParts('a:b OR c').map((part) => part.kind)).toEqual(['field', 'value', 'operator', 'value']);
    expect(queryChipParts('ORDER')).toEqual([{ kind: 'value', text: 'ORDER' }]);
  });

  it('turns a finished field:value into a chip at once, and flags unknown fields', () => {
    expect(endsWithTerm('status:open ')).toBe(true);
    expect(endsWithTerm('status:open')).toBe(false);
    expect(endsWithTerm('(status:open ')).toBe(false);
    expect(queryChips(parseQuery('status:open -nope:x'), FIELDS).map((chip) => [chip.text, chip.negated, chip.unknown])).toEqual([['status:open', false, []], ['-nope:x', true, ['nope']]]);
  });
});

@Component({
  imports: [OxQueryInput],
  template: `<ox-query-input [(query)]="query" [fields]="fields" />`,
})
class Host {
  readonly query = signal<Query>(EMPTY_QUERY);
  readonly fields = FIELDS;
}

const key = (target: HTMLElement, name: string): void => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
};

describe('OxQueryInput', () => {
  const setup = async (query = 'status:open') => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.query.set(parseQuery(query));
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector<HTMLInputElement>('input')!;
    const type = async (value: string): Promise<void> => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const text = (): string => formatQuery(fixture.componentInstance.query());
    return { fixture, root, input, type, text };
  };

  it('draws the query as chips, removes one and clears all', async () => {
    const { fixture, root, text } = await setup('status:open assignee:sam');
    expect([...root.querySelectorAll('.ox-query-input-chip-text')].map((chip) => chip.textContent?.trim())).toEqual(['status:open', 'assignee:sam']);
    root.querySelector<HTMLElement>('[aria-label="Remove filter status:open"]')!.click();
    await fixture.whenStable();
    expect(text()).toBe('assignee:sam');
    root.querySelector<HTMLElement>('[aria-label="Clear all filters"]')!.click();
    await fixture.whenStable();
    expect(text()).toBe('');
  });

  it('commits typed terms on Enter and on a space after field:value, and keeps free text', async () => {
    const { input, type, text } = await setup('');
    await type('status:open ');
    expect(text()).toBe('status:open');
    expect(input.value).toBe('');
    await type('"free text"');
    key(input, 'Enter');
    expect(text()).toBe('status:open "free text"');
  });

  it('walks the suggestions as a combobox and takes one with Enter', async () => {
    const { fixture, input, type, text } = await setup('');
    input.focus();
    await type('status:');
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    const options = document.querySelectorAll('[role="option"]');
    expect([...options].map((option) => option.textContent)).toEqual(['openStatus', 'reviewStatus', 'doneStatus']);
    key(input, 'ArrowDown');
    key(input, 'ArrowDown');
    await fixture.whenStable();
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1].id);
    expect(options[1].getAttribute('aria-selected')).toBe('true');
    key(input, 'Enter');
    await fixture.whenStable();
    expect(text()).toBe('status:review');
  });

  it('takes the last chip back for editing on Backspace, and closes the list on Escape', async () => {
    const { fixture, input, type, text } = await setup('status:open assignee:sam');
    key(input, 'Backspace');
    await fixture.whenStable();
    expect(text()).toBe('status:open');
    expect(input.value).toBe('assignee:sam');
    input.focus();
    await type('status:');
    expect(document.querySelectorAll('[role="option"]').length).toBeGreaterThan(0);
    key(input, 'Escape');
    await fixture.whenStable();
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0);
  });

  it('flags a chip that names an unknown field', async () => {
    const { root } = await setup('nope:x');
    expect(root.querySelector('.ox-query-input-chip-unknown')).not.toBeNull();
    expect(root.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Unknown field: nope');
  });
});

@Component({
  imports: [OxQueryInput, OxQueryChip, OxQuerySuggestion],
  template: `
    <ox-query-input [(query)]="query" [fields]="fields">
      <ng-template oxQueryChip let-chip><b class="mine">{{ chip.text.toUpperCase() }}</b></ng-template>
      <ng-template oxQuerySuggestion let-suggestion let-active="active"><em class="pick">{{ suggestion.label }}{{ active ? '!' : '' }}</em></ng-template>
    </ox-query-input>
  `,
})
class SlotHost {
  readonly query = signal<Query>(parseQuery('status:open'));
  readonly fields = FIELDS;
}

describe('OxQueryInput slots', () => {
  it('draws chips and suggestions from the templates', async () => {
    const fixture = TestBed.createComponent(SlotHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.mine')?.textContent).toBe('STATUS:OPEN');
    const input = root.querySelector('input')!;
    input.focus();
    input.value = 'status:';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect([...document.querySelectorAll('.pick')].map((pick) => pick.textContent)).toEqual(['open', 'review', 'done']);
  });
});

describe('OxQueryInput in a theme', () => {
  it('has the clear button on the line of the filter icon', async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(SlotHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const middle = (part: string): number => {
      const { top, height } = (fixture.nativeElement as HTMLElement).querySelector(part)!.getBoundingClientRect();
      return top + height / 2;
    };
    expect(middle('.ox-query-input-clear svg')).toBeCloseTo(middle('.ox-query-input-icon svg'), 1);
    fixture.destroy();
  });
});
