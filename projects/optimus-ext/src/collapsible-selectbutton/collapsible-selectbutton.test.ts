import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { provideOptimus } from '@openng/optimus-ui/config';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import Aura from '@openng/optimus-ui-themes/aura';
import { OxCollapsibleSelectButton, type SelectButtonCollapse } from './collapsible-selectbutton';

const DAYS = [
  { label: 'Monday', value: 'mon' },
  { label: 'Tuesday', value: 'tue' },
  { label: 'Wednesday', value: 'wed' },
];

@Component({
  imports: [SelectButton, OxCollapsibleSelectButton, FormsModule],
  template: `
    <div class="room" style="display: flex; gap: 8px" [style.width.px]="width()">
      <span style="flex: none; width: 20px"></span>
      <p-selectbutton
        [oxCollapsible]="mode()"
        [options]="options"
        optionLabel="label"
        optionValue="value"
        [allowEmpty]="false"
        [ngModel]="value()"
        (ngModelChange)="value.set($event)"
        (onChange)="changes.push($event.value)"
        (onCollapse)="collapses.push($event)"
      />
    </div>
  `,
})
class Host {
  readonly options = DAYS;
  readonly width = signal(900);
  readonly mode = signal<SelectButtonCollapse>('auto');
  readonly value = signal('tue');
  readonly changes: unknown[] = [];
  readonly collapses: boolean[] = [];
}

async function render(inputs: { width?: number; mode?: SelectButtonCollapse } = {}): Promise<{ fixture: ComponentFixture<Host>; el: HTMLElement }> {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  fixture.componentInstance.width.set(inputs.width ?? 900);
  fixture.componentInstance.mode.set(inputs.mode ?? 'auto');
  await settle(fixture);
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

/** Lets the resize observer, the effects and change detection run. */
async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  fixture.detectChanges();
}

const buttons = (el: HTMLElement) => el.querySelector('p-selectbutton') as HTMLElement;
const select = (el: HTMLElement) => el.querySelector('p-select');
const visible = (node: HTMLElement) => getComputedStyle(node).display !== 'none';

describe('p-selectbutton[oxCollapsible]', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => document.body.replaceChildren());

  it('shows the buttons while they fit', async () => {
    const { el } = await render();
    expect(visible(buttons(el))).toBe(true);
    expect(select(el)).toBeNull();
  });

  it('shows a select with the same options and value when they do not fit, and back when they do', async () => {
    const { fixture, el } = await render({ width: 120 });
    expect(visible(buttons(el))).toBe(false);
    expect(select(el)).not.toBeNull();
    expect(select(el)?.querySelector('.p-select-label')?.textContent?.trim()).toBe('Tuesday');
    expect(fixture.componentInstance.collapses).toEqual([true]);

    fixture.componentInstance.width.set(900);
    await settle(fixture);
    expect(visible(buttons(el))).toBe(true);
    expect(select(el)).toBeNull();
    expect(fixture.componentInstance.collapses).toEqual([true, false]);
  });

  it('collapses always, and never, whatever the room', async () => {
    const always = await render({ mode: 'always' });
    expect(select(always.el)).not.toBeNull();
    TestBed.resetTestingModule();
    document.body.replaceChildren();
    const never = await render({ width: 120, mode: 'never' });
    expect(select(never.el)).toBeNull();
    expect(visible(buttons(never.el))).toBe(true);
  });

  it('writes a pick in the select to the form control and to onChange', async () => {
    const { fixture, el } = await render({ mode: 'always' });
    const component = fixture.componentInstance;
    const selectDebug = fixture.debugElement.query((node) => node.nativeElement === select(el));
    selectDebug.componentInstance.onChange.emit({ originalEvent: new Event('change'), value: 'wed' });
    await settle(fixture);
    expect(component.value()).toBe('wed');
    expect(component.changes).toEqual(['wed']);
  });

  it('follows the value the form control writes', async () => {
    const { fixture, el } = await render({ mode: 'always' });
    fixture.componentInstance.value.set('mon');
    await settle(fixture);
    const sbValue = fixture.debugElement.query((node) => node.nativeElement === buttons(el)).injector.get(SelectButton).value;
    expect(sbValue).toBe('mon');
    expect(select(el)?.querySelector('.p-select-label')?.textContent?.trim()).toBe('Monday');
  });

  it('sizes the select to the longest label, from tokens', async () => {
    const { el } = await render({ mode: 'always' });
    const width = (select(el) as HTMLElement).getBoundingClientRect().width;
    expect(width).toBeGreaterThan('Wednesday'.length * 5);
    expect(getComputedStyle(select(el) as HTMLElement).maxWidth).toBe('100%');
  });
});
