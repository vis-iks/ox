import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxSelectionBar, SELECTION_BAR_TRANSLATION_KEYS } from './selection-bar';

@Component({
  imports: [OxSelectionBar],
  template: `
    <ox-selection-bar [count]="count" [total]="total" [selectAllVisible]="true" [floating]="floating" (onClear)="events.push('clear')" (onSelectAll)="events.push('all')">
      <span class="action"></span>
    </ox-selection-bar>
  `,
})
class Host {
  count = 3;
  total: number | null = 120;
  floating = false;
  events: string[] = [];
}

function render(setup: (host: Host) => void = () => undefined) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, bar: el.querySelector('ox-selection-bar') as HTMLElement };
}

describe('OxSelectionBar', () => {
  it('says how many are selected, of how many', () => {
    const { bar } = render();
    expect(bar.querySelector('.ox-selection-bar-count')?.textContent?.trim()).toBe('3 of 120 selected');
    expect(bar.querySelector('.ox-selection-bar-count')?.getAttribute('role')).toBe('status');
    expect(bar.getAttribute('aria-label')).toBe('Bulk actions');
  });

  it('says only the count without a total', () => {
    const { bar } = render((h) => (h.total = null));
    expect(bar.querySelector('.ox-selection-bar-count')?.textContent?.trim()).toBe('3 selected');
  });

  it('projects the actions', () => {
    const { bar } = render();
    expect(bar.querySelector('.ox-selection-bar-actions .action')).not.toBeNull();
  });

  it('draws nothing and is hidden at zero', () => {
    const { bar } = render((h) => (h.count = 0));
    expect(bar.hidden).toBe(true);
    expect(bar.querySelector('.p-toolbar')).toBeNull();
  });

  it('offers Select all only while some rows are not selected, and emits both buttons', () => {
    const { fixture, bar } = render();
    const buttons = Array.from(bar.querySelectorAll('.ox-selection-bar-end button'));
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Select all 120', 'Clear selection']);
    (buttons[0] as HTMLElement).click();
    (buttons[1] as HTMLElement).click();
    expect(fixture.componentInstance.events).toEqual(['all', 'clear']);
    fixture.componentInstance.count = 120;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(bar.querySelectorAll('.ox-selection-bar-end button')).toHaveLength(1);
  });

  it('floats when asked', () => {
    expect(render((h) => (h.floating = true)).bar.classList).toContain('ox-selection-bar-floating');
    expect(render().bar.classList).not.toContain('ox-selection-bar-floating');
  });

  it("takes its texts from Optimus's translation", () => {
    TestBed.resetTestingModule();
    TestBed.inject(Optimus).setTranslation({
      [SELECTION_BAR_TRANSLATION_KEYS.selectedOf]: '{count} van {total} geselecteerd',
      aria: { [SELECTION_BAR_TRANSLATION_KEYS.region]: 'Bulkacties' },
    } as never);
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const bar = (fixture.nativeElement as HTMLElement).querySelector('ox-selection-bar') as HTMLElement;
    expect(bar.querySelector('.ox-selection-bar-count')?.textContent?.trim()).toBe('3 van 120 geselecteerd');
    expect(bar.getAttribute('aria-label')).toBe('Bulkacties');
  });
});
