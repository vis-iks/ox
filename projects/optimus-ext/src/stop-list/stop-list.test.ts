import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxStopList, STOP_LIST_TRANSLATION_KEYS } from './stop-list';

@Component({
  selector: 'ox-test-host',
  imports: [OxStopList],
  template: `
    <ox-stop-list [stops]="stops()" [actionLabel]="actionLabel()" [swappable]="swappable()" (onAction)="swaps = swaps + 1" (onSwap)="swapped.push($event)">
      <ng-template #stop let-name let-index="index" let-first="first" let-last="last">
        <span class="row">{{ name }}|{{ index }}|{{ first }}|{{ last }}</span>
      </ng-template>
    </ox-stop-list>
  `,
})
class HostComponent {
  readonly stops = signal<string[]>(['A', 'B', 'C']);
  readonly actionLabel = signal('');
  readonly swappable = signal(false);
  readonly swapped: number[] = [];
  swaps = 0;
}

function render() {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, component: fixture.componentInstance };
}

const rows = (host: HTMLElement): string[] => Array.from(host.querySelectorAll('.row')).map((r) => r.textContent ?? '');

describe('OxStopList', () => {
  it("draws each stop's template with its position", () => {
    const { host } = render();
    expect(rows(host)).toEqual(['A|0|true|false', 'B|1|false|false', 'C|2|false|true']);
  });

  it('marks the first with a ring, the ones between smaller, the last with a pin', () => {
    const { host } = render();
    const marks = Array.from(host.querySelectorAll('.ox-stop-list-mark'));
    expect(marks.map((m) => m.classList.contains('pi-circle'))).toEqual([true, true, false]);
    expect(marks[1].classList.contains('ox-stop-list-mark-via')).toBe(true);
    expect(marks[2].classList.contains('pi-map-marker')).toBe(true);
    expect(marks[2].classList.contains('ox-stop-list-mark-end')).toBe(true);
    expect(marks.every((m) => m.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('joins the stops with a line each, none after the last', () => {
    const { host } = render();
    expect(host.querySelectorAll('.ox-stop-list-way')).toHaveLength(2);
  });

  it('names the first and last stop for screen readers', () => {
    const { host } = render();
    const hidden = Array.from(host.querySelectorAll('.ox-stop-list-hidden')).map((e) => e.textContent);
    expect(hidden).toEqual(['Start', 'End']);
  });

  it('shows the action for exactly two stops and a label, and emits it', () => {
    const { fixture, host, component } = render();
    component.actionLabel.set('Swap');
    fixture.detectChanges();
    expect(host.querySelector('button')).toBeNull();
    component.stops.set(['A', 'B']);
    fixture.detectChanges();
    const button = host.querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Swap');
    expect(host.querySelector('ox-stop-list')?.classList.contains('ox-stop-list-has-action')).toBe(true);
    button.click();
    expect(component.swaps).toBe(1);
    component.actionLabel.set('');
    fixture.detectChanges();
    expect(host.querySelector('button')).toBeNull();
  });

  it('puts a swap button between every two stops, named after both', () => {
    const { fixture, host, component } = render();
    expect(host.querySelectorAll('button').length).toBe(0);
    component.swappable.set(true);
    fixture.detectChanges();
    const buttons = Array.from(host.querySelectorAll('button'));
    expect(buttons.length).toBe(2);
    expect(new Set(buttons.map((b) => b.getAttribute('aria-label'))).size).toBe(2);
    buttons[1].click();
    expect(component.swapped).toEqual([1]);
    component.stops.set(['A']);
    fixture.detectChanges();
    expect(host.querySelector('button')).toBeNull();
  });

  it('shows the action button instead of the swap button for two stops', () => {
    const { fixture, host, component } = render();
    component.swappable.set(true);
    component.actionLabel.set('Swap');
    component.stops.set(['A', 'B']);
    fixture.detectChanges();
    expect(host.querySelectorAll('button').length).toBe(1);
    host.querySelector('button')!.click();
    expect([component.swaps, component.swapped.length]).toEqual([1, 0]);
  });

  it("takes the spoken names from Optimus's translation", () => {
    TestBed.resetTestingModule();
    TestBed.inject(Optimus).setTranslation({
      aria: { [STOP_LIST_TRANSLATION_KEYS.start]: 'Begin', [STOP_LIST_TRANSLATION_KEYS.end]: 'Einde' },
    } as never);
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const hidden = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.ox-stop-list-hidden')).map((e) => e.textContent);
    expect(hidden).toEqual(['Begin', 'Einde']);
  });
});
