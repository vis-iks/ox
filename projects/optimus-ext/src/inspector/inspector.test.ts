import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxInspector, OxInspectorActions, OxInspectorFoot, OxInspectorHeader, OxInspectorStatus, OxInspectorTools } from './inspector';
import { INSPECTOR_OVERLAYS, dragHeight, settleSize, sizeCss, sizeHeight, toggledSize } from './inspector-model';

@Component({
  imports: [OxInspector, OxInspectorActions, OxInspectorFoot, OxInspectorHeader, OxInspectorStatus, OxInspectorTools],
  template: `
    <div style="position: relative; height: 600px; width: 800px">
      <ox-inspector [title]="'checkout-api'" [subtitle]="'svc-1'" [phoneQuery]="phoneQuery()" [overlayQuery]="phoneQuery()" [hasNext]="true" [(size)]="size" (onClose)="closed = closed + 1" (onPrevious)="previous = previous + 1" (onNext)="next = next + 1" (onSheetHeight)="covered = $event">
        <p class="content">{{ 'Details' }}</p>
        @if (slots()) {
          <ng-template oxInspectorHeader let-view><strong class="own-header">{{ view.title }} here</strong></ng-template>
          <ng-template oxInspectorStatus><span class="own-status">{{ 'Healthy' }}</span></ng-template>
          <ng-template oxInspectorTools><button type="button" class="own-tool">{{ 'Follow' }}</button></ng-template>
          <ng-template oxInspectorActions><button type="button" class="own-action">{{ 'Edit' }}</button></ng-template>
          <ng-template oxInspectorFoot><p class="own-foot">{{ 'Activity' }}</p></ng-template>
        }
      </ox-inspector>
    </div>
  `,
})
class Host {
  readonly phoneQuery = signal('not all');
  readonly slots = signal(false);
  readonly size = signal<'peek' | 'half' | 'full'>('half');
  closed = 0;
  previous = 0;
  next = 0;
  covered = -1;
}

describe('inspector model', () => {
  it('rests at the header, 45 % or 88 % of the window', () => {
    expect([sizeHeight('peek', 800, 60), sizeHeight('half', 800, 60), sizeHeight('full', 800, 60)]).toEqual([60, 360, 704]);
    expect([sizeCss('peek', 60), sizeCss('half', 60), sizeCss('full', 60)]).toEqual(['60px', '45dvh', '88dvh']);
  });

  it('keeps a drag between the header and the full height', () => {
    expect([dragHeight(360, 40, 800, 60), dragHeight(360, -900, 800, 60), dragHeight(360, 900, 800, 60)]).toEqual([400, 60, 704]);
  });

  it('settles a released drag on the nearest size in its direction, flicks carrying it further', () => {
    expect(settleSize('half', 360, 400, 0, 800, 60)).toBe('full');
    expect(settleSize('half', 360, 330, 0, 800, 60)).toBe('peek');
    expect(settleSize('peek', 60, 55, 0, 800, 60)).toBe('peek');
    expect(settleSize('full', 704, 710, 0, 800, 60)).toBe('full');
    expect(settleSize('peek', 60, 200, 0, 800, 60)).toBe('half');
    expect(settleSize('peek', 60, 200, 3, 800, 60)).toBe('full');
  });

  it('toggles between the header alone and half', () => {
    expect([toggledSize('peek'), toggledSize('half'), toggledSize('full')]).toEqual(['half', 'peek', 'peek']);
  });
});

describe('OxInspector', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: HTMLElement;
  const pane = (): HTMLElement => host.querySelector('ox-inspector') as HTMLElement;
  const labels = (): string[] => [...pane().querySelectorAll('.ox-inspector-nav button[aria-label]')].map((button) => button.getAttribute('aria-label') as string);

  beforeEach(() => {
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('is a landmark named after its title, with a heading, a subtitle and its buttons', () => {
    expect(pane().getAttribute('role')).toBe('complementary');
    expect(pane().getAttribute('aria-label')).toBe('checkout-api');
    expect(pane().querySelector('h2')?.textContent).toBe('checkout-api');
    expect(pane().querySelector('.ox-inspector-subtitle')?.textContent).toBe('svc-1');
    expect(labels()).toEqual(['Previous item', 'Next item', 'Close the details']);
    expect(pane().querySelector('.content')?.textContent).toBe('Details');
    expect(pane().querySelector('.ox-inspector-status')).toBeNull();
    expect(pane().querySelector('.ox-inspector-grabber')).toBeNull();
  });

  it('reports previous, next and close, and leaves previous off when it cannot be pressed', () => {
    const buttons = [...pane().querySelectorAll<HTMLButtonElement>('.ox-inspector-nav button')];
    expect(buttons[0].disabled).toBe(true);
    buttons[1].click();
    buttons[2].click();
    expect([fixture.componentInstance.previous, fixture.componentInstance.next, fixture.componentInstance.closed]).toEqual([0, 1, 1]);
  });

  it('closes on Escape inside, and on Escape elsewhere unless an overlay is open', () => {
    pane().querySelector<HTMLElement>('.content')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(fixture.componentInstance.closed).toBe(1);
    const mask = document.createElement('div');
    mask.className = 'p-dialog-mask';
    document.body.append(mask);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(fixture.componentInstance.closed).toBe(1);
    mask.remove();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(fixture.componentInstance.closed).toBe(2);
    expect(INSPECTOR_OVERLAYS).toContain('.p-dialog-mask');
  });

  it('replaces only the slot it is given: header, status, tools, actions and foot, keeping the buttons and the name', () => {
    fixture.componentInstance.slots.set(true);
    fixture.detectChanges();
    expect(pane().querySelector('h2')).toBeNull();
    expect(pane().querySelector('.own-header')?.textContent).toBe('checkout-api here');
    expect(pane().querySelector('.ox-inspector-status .own-status')).not.toBeNull();
    expect(pane().querySelector('.ox-inspector-nav .own-tool')).not.toBeNull();
    expect(pane().querySelector('.ox-inspector-actions .own-action')).not.toBeNull();
    expect(pane().querySelector('.ox-inspector-body .own-foot')).not.toBeNull();
    expect(pane().getAttribute('aria-label')).toBe('checkout-api');
    expect(labels()).toEqual(['Previous item', 'Next item', 'Close the details']);
    pane().querySelector<HTMLButtonElement>('.ox-inspector-nav button[aria-label="Close the details"]')?.click();
    expect(fixture.componentInstance.closed).toBe(1);
  });

  it('is a bottom sheet on a phone whose handle folds and opens it and tells how high it is', () => {
    fixture.componentInstance.phoneQuery.set('all');
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
    expect(pane().classList).toContain('ox-inspector-phone');
    const grabber = pane().querySelector<HTMLButtonElement>('.ox-inspector-grabber') as HTMLButtonElement;
    expect(grabber.getAttribute('aria-expanded')).toBe('true');
    expect(pane().style.getPropertyValue('--ox-inspector-sheet-height')).toBe('45dvh');
    expect(fixture.componentInstance.covered).toBe(Math.round(innerHeight * 0.45));
    grabber.click();
    fixture.detectChanges();
    TestBed.tick();
    expect(fixture.componentInstance.size()).toBe('peek');
    expect(grabber.getAttribute('aria-expanded')).toBe('false');
    expect(grabber.getAttribute('aria-label')).toBe('Show more of the details');
    expect(pane().classList).toContain('ox-inspector-peek');
    expect(fixture.componentInstance.covered).toBeGreaterThan(0);
    expect(fixture.componentInstance.covered).toBeLessThan(200);
    // The header's buttons still work on a sheet.
    pane().querySelector<HTMLButtonElement>('.ox-inspector-nav button[aria-label="Close the details"]')?.click();
    expect(fixture.componentInstance.closed).toBe(1);
  });

  it('takes its words from the translation', () => {
    TestBed.inject(Optimus).setTranslation({ aria: { oxInspectorClose: 'Sluiten' } } as never);
    TestBed.tick();
    fixture.detectChanges();
    expect(labels()[2]).toBe('Sluiten');
  });
});
