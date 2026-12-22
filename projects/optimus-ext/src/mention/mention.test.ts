import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Optimus, provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { MENTION_TRANSLATION_KEYS, OxMention } from './mention';
import { mentionQueryAt, mentionSuggestions, type OxMentionTrigger } from './mention-query';

const TRIGGERS: OxMentionTrigger[] = [
  {
    char: '@',
    options: [
      { value: 'anouk', label: 'Anouk Bos', description: '@anouk' },
      { value: 'daan', label: 'Daan Koster', description: '@daan' },
      { value: 'lotte', label: 'Lotte van Dijk', description: '@lotte' },
    ],
  },
  { char: '#', options: [{ value: 'cycling', label: 'cycling' }, { value: 'baking', label: 'baking' }] },
];

@Component({
  imports: [OxMention, FormsModule],
  template: `<ox-mention [triggers]="triggers" [(ngModel)]="text" ariaLabel="Message" [enterSends]="enterSends()" (onSubmit)="submitted = submitted + 1" (onSelect)="picked.push($event.option.value)" />`,
})
class Host {
  readonly triggers = TRIGGERS;
  text = '';
  submitted = 0;
  readonly picked: string[] = [];
  readonly enterSends = signal(false);
}

@Component({
  imports: [OxMention, ReactiveFormsModule],
  template: `<ox-mention [triggers]="triggers" [formControl]="control" />`,
})
class FormHost {
  readonly triggers = TRIGGERS;
  readonly control = new FormControl('hello');
}

async function render<T extends object>(type: new () => T) {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(type);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable(); // the form's first (empty) write
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const area = el.querySelector('textarea') as HTMLTextAreaElement;
  const type_ = async (text: string) => {
    area.focus();
    area.value = text;
    area.setSelectionRange(text.length, text.length);
    area.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const key = (name: string, init: KeyboardEventInit = {}) => {
    area.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }));
    fixture.detectChanges();
  };
  const options = () => Array.from(document.querySelectorAll('[role="option"]')).map((node) => node.querySelector('.ox-mention-label')?.textContent?.trim());
  return { fixture, el, area, type: type_, key, options };
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('mention query logic', () => {
  it('finds the word after a trigger at the start or after a space', () => {
    expect(mentionQueryAt('Hello @an', 9, ['@', '#'])).toEqual({ trigger: '@', text: 'an', start: 6 });
    expect(mentionQueryAt('#Gold', 5, ['@', '#'])).toEqual({ trigger: '#', text: 'gold', start: 0 });
    expect(mentionQueryAt('mail@an', 7, ['@', '#'])).toBeNull();
    expect(mentionQueryAt('Hello @an', 9, ['#'])).toBeNull();
    expect(mentionQueryAt('cost $5', 7, ['$'])).toEqual({ trigger: '$', text: '5', start: 5 });
  });

  it('puts prefix matches before the others', () => {
    const [{ options }] = TRIGGERS;
    expect(mentionSuggestions({ trigger: '@', text: 'd', start: 0 }, options).map((option) => option.value)).toEqual(['daan', 'lotte']);
    expect(mentionSuggestions({ trigger: '@', text: 'a', start: 0 }, options, 1).map((option) => option.value)).toEqual(['anouk']);
  });
});

describe('OxMention', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => document.body.querySelectorAll('ox-mention, .cdk-overlay-container').forEach((node) => node.remove()));

  it('opens a list after a trigger and filters it as you type', async () => {
    const { area, type, options } = await render(Host);
    expect(area.getAttribute('role')).toBe('combobox');
    expect(area.getAttribute('aria-expanded')).toBe('false');
    await type('Hi @');
    expect(options()).toEqual(['Anouk Bos', 'Daan Koster', 'Lotte van Dijk']);
    await type('Hi @da');
    expect(options()).toEqual(['Daan Koster']);
    await type('Hi there');
    expect(options()).toEqual([]);
  });

  it('is a combobox: it controls the listbox and points at the highlighted option', async () => {
    const { area, type, key } = await render(Host);
    await type('@');
    const list = document.querySelector('[role="listbox"]') as HTMLElement;
    expect(area.getAttribute('aria-expanded')).toBe('true');
    expect(area.getAttribute('aria-controls')).toBe(list.id);
    expect(area.getAttribute('aria-activedescendant')).toBe(list.querySelectorAll('[role="option"]')[0].id);
    key('ArrowDown');
    expect(area.getAttribute('aria-activedescendant')).toBe(list.querySelectorAll('[role="option"]')[1].id);
    expect(list.querySelectorAll('[role="option"]')[1].getAttribute('aria-selected')).toBe('true');
    key('ArrowUp');
    key('ArrowUp');
    expect(area.getAttribute('aria-activedescendant')).toBe(list.querySelectorAll('[role="option"]')[2].id);
    expect(list.getAttribute('aria-label')).toBe('Suggestions');
  });

  it('announces how many suggestions there are', async () => {
    const { el, type } = await render(Host);
    await type('@');
    expect(el.querySelector('[role="status"]')?.textContent).toContain('3 suggestions available');
  });

  it('inserts the highlighted option on Enter, with the caret after it', async () => {
    const { fixture, area, type, key, options } = await render(Host);
    await type('Hi @');
    key('ArrowDown');
    key('Enter');
    await tick();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(area.value).toBe('Hi @daan ');
    expect(fixture.componentInstance.text).toBe('Hi @daan ');
    expect(fixture.componentInstance.picked).toEqual(['daan']);
    expect(area.selectionStart).toBe(9);
    expect(options()).toEqual([]);
  });

  it('inserts an option clicked in the list, and a hash tag with Tab', async () => {
    const { fixture, area, type, key } = await render(Host);
    await type('@lo');
    (document.querySelector('[role="option"]') as HTMLElement).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    await tick();
    expect(area.value).toBe('@lotte ');
    await type('#ba');
    key('Tab');
    await tick();
    expect(area.value).toBe('#baking ');
    expect(fixture.componentInstance.picked).toEqual(['lotte', 'baking']);
  });

  it('closes on Escape without letting the key reach a dialog around it', async () => {
    const { el, type, key, options } = await render(Host);
    await type('@');
    const outer = vi.fn();
    el.addEventListener('keydown', outer);
    key('Escape');
    expect(options()).toEqual([]);
    expect(outer).not.toHaveBeenCalled();
  });

  it('submits on Ctrl+Enter, or on Enter alone with enterSends, never while a list is open', async () => {
    const { fixture, type, key } = await render(Host);
    await type('hello');
    key('Enter');
    expect(fixture.componentInstance.submitted).toBe(0);
    key('Enter', { ctrlKey: true });
    expect(fixture.componentInstance.submitted).toBe(1);
    fixture.componentInstance.enterSends.set(true);
    fixture.detectChanges();
    key('Enter', { shiftKey: true });
    expect(fixture.componentInstance.submitted).toBe(1);
    key('Enter');
    expect(fixture.componentInstance.submitted).toBe(2);
    await type('@');
    key('Enter');
    expect(fixture.componentInstance.submitted).toBe(2);
  });

  it('is a form control', async () => {
    const { fixture, area, type } = await render(FormHost);
    expect(area.value).toBe('hello');
    await type('typed');
    expect(fixture.componentInstance.control.value).toBe('typed');
    fixture.componentInstance.control.disable();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(area.disabled).toBe(true);
  });

  it("takes its texts from Optimus's translation", async () => {
    const { fixture, type } = await render(Host);
    TestBed.inject(Optimus).setTranslation({ aria: { [MENTION_TRANSLATION_KEYS.suggestions]: 'Suggesties' } } as never);
    fixture.detectChanges();
    await type('@');
    expect(document.querySelector('[role="listbox"]')?.getAttribute('aria-label')).toBe('Suggesties');
  });
});
