import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxItemPicker, OxPickerButton } from './item-picker';
import { type PickerItem, canCreateItem, idsOf } from './item-picker-model';

const ITEMS: readonly PickerItem[] = [{ id: 'bug', label: 'Bug', detail: 'Broken', color: 'red' }, { id: 'docs', label: 'Docs' }, { id: 'map', label: 'Map' }];

describe('the model of the item picker', () => {
  it('creates only a name that is typed and not there yet', () => {
    expect(['', '  ', 'bug ', 'Bugs'].map((query) => canCreateItem(ITEMS, query))).toEqual([false, false, false, true]);
  });
  it('makes ids of whatever the list holds', () => {
    expect([idsOf(null), idsOf(undefined), idsOf('a'), idsOf(['a', 'b'])]).toEqual([[], [], ['a'], ['a', 'b']]);
  });
});

describe('OxItemPicker', () => {
  async function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxItemPicker);
    document.body.append(fixture.nativeElement);
    for (const [name, value] of Object.entries({ label: 'Labels', items: ITEMS, ...inputs })) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    await fixture.whenStable();
    const panel = () => document.querySelector<HTMLElement>('.ox-item-picker-panel');
    const options = () => [...(panel()?.querySelectorAll<HTMLElement>('[role=option]') ?? [])];
    return { fixture, picker: fixture.componentInstance, panel, options };
  }

  it('opens on the search field, marks what is picked and adds a tick', async () => {
    const { fixture, picker, panel, options } = await render({ multiple: true, selected: ['bug'] });
    await vi.waitFor(() => expect(document.activeElement).toBe(panel()!.querySelector('input[role=searchbox]')));
    expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    options()[2].click();
    await fixture.whenStable();
    expect(picker.selected()).toEqual(['bug', 'map']);
    expect(panel()).not.toBeNull();
    fixture.destroy();
  });

  it('takes one without `multiple`, and closes', async () => {
    const { fixture, picker, panel, options } = await render({ selected: ['bug'] });
    options()[1].click();
    expect(picker.selected()).toEqual(['docs']);
    await vi.waitFor(() => expect(panel()).toBeNull());
    fixture.destroy();
  });

  it('offers to create what was typed', async () => {
    const { fixture, picker, panel } = await render({ multiple: true, creatable: true });
    const made: string[] = [];
    picker.onCreate.subscribe((name) => made.push(name));
    const field = panel()!.querySelector<HTMLInputElement>('input[role=searchbox]')!;
    field.value = 'Speed';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await vi.waitFor(() => expect(panel()!.querySelector('.ox-item-picker-footer')?.textContent?.trim()).toBe('Create "Speed"'));
    panel()!.querySelector<HTMLElement>('.ox-item-picker-footer button')!.click();
    expect(made).toEqual(['Speed']);
    fixture.destroy();
  });

  it('shows the value itself as the button, with the label as its name', async () => {
    @Component({
      imports: [OxItemPicker, OxPickerButton],
      template: `<ox-item-picker label="Status: To do" [items]="items"><ng-template oxPickerButton><b>To do</b></ng-template></ox-item-picker>`,
    })
    class Host {
      readonly items = ITEMS;
    }
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.querySelector('b')!.textContent).toBe('To do');
    expect(button.textContent!.trim()).toBe('To do');
    expect(button.querySelector('.pi')).toBeNull();
    expect(button.getAttribute('aria-label')).toBe('Status: To do');
    expect(button.classList).toContain('ox-item-picker-value');
  });
});
