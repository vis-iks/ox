import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Optimus } from '@openng/optimus-ui/config';
import { OxPanZoom, OxPanZoomControls, OxPanZoomOverview } from './pan-zoom';
import type { PanZoomController } from './pan-zoom-controller';

@Component({
  imports: [OxPanZoom],
  template: `
    <ox-pan-zoom style="display: block; width: 400px; height: 300px" focusable panIgnore=".own" (onSurfaceClick)="clicks.update((n) => n + 1)">
      <div class="own" id="own">{{ text }}</div>
      <input id="field" [attr.aria-label]="text" />
    </ox-pan-zoom>
  `,
})
class Host {
  readonly text = 'own';
  readonly clicks = signal(0);
}

@Component({
  imports: [OxPanZoom, OxPanZoomControls, OxPanZoomOverview],
  template: `
    <ox-pan-zoom style="display: block; width: 400px; height: 300px" focusable>
      <ng-template oxPanZoomControls let-pz let-percent="percent"><button type="button" id="mine" (click)="pz.zoomIn()">{{ percent }}</button></ng-template>
      <ng-template oxPanZoomOverview let-pz><i id="overview">{{ pz.size().width }}</i></ng-template>
    </ox-pan-zoom>
  `,
})
class Slots {}

function pointer(type: string, init: PointerEventInit): PointerEvent {
  return new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, ...init });
}

describe('OxPanZoom', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function setup<T>(component: new () => T): Promise<{ fixture: ComponentFixture<T>; host: HTMLElement; surface: HTMLElement; pz: PanZoomController }> {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    await fixture.whenStable();
    const surface = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('ox-pan-zoom')!;
    // The resize observer reports the size after the first layout.
    const pz = (fixture.debugElement.query(By.directive(OxPanZoom)).componentInstance as OxPanZoom).controller();
    await vi.waitFor(() => expect(pz.size().width).toBeGreaterThan(0), 5000);
    return { fixture, host: fixture.nativeElement as HTMLElement, surface, pz };
  }

  it('knows its size and moves the world with its view', async () => {
    const { fixture, surface, pz } = await setup(Host);
    expect(pz.size()).toEqual({ width: 400, height: 300 });
    expect(surface.querySelector<HTMLElement>('.ox-pan-zoom-world')?.style.transform).toBe('translate(0px, 0px) scale(1)');
    pz.zoomIn();
    fixture.detectChanges();
    expect(surface.querySelector<HTMLElement>('.ox-pan-zoom-world')?.style.transform).toContain('scale(1.25)');
    expect(surface.querySelector('.ox-pan-zoom-zoom')?.textContent).toBe('125%');
  });

  it('zooms with the wheel about the pointer and pans by dragging the background', async () => {
    const { surface, pz } = await setup(Host);
    const wheel = new WheelEvent('wheel', { deltaY: -100, clientX: surface.getBoundingClientRect().left + 10, clientY: surface.getBoundingClientRect().top + 10, bubbles: true, cancelable: true });
    surface.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(pz.view().k).toBeGreaterThan(1);
    const before = pz.view();
    surface.dispatchEvent(pointer('pointerdown', { clientX: 100, clientY: 100 }));
    surface.dispatchEvent(pointer('pointermove', { clientX: 130, clientY: 120 }));
    surface.dispatchEvent(pointer('pointerup', { clientX: 130, clientY: 120 }));
    expect(pz.view().x).toBeCloseTo(before.x + 30);
    expect(pz.view().y).toBeCloseTo(before.y + 20);
  });

  it('tells a click on the background from a drag, and leaves what it is told to ignore alone', async () => {
    const { fixture, host, surface, pz } = await setup(Host);
    surface.dispatchEvent(pointer('pointerdown', { clientX: 50, clientY: 50 }));
    surface.dispatchEvent(pointer('pointerup', { clientX: 50, clientY: 50 }));
    expect(fixture.componentInstance.clicks()).toBe(1);
    surface.dispatchEvent(pointer('pointerdown', { clientX: 50, clientY: 50 }));
    surface.dispatchEvent(pointer('pointermove', { clientX: 90, clientY: 50 }));
    surface.dispatchEvent(pointer('pointerup', { clientX: 90, clientY: 50 }));
    expect(fixture.componentInstance.clicks()).toBe(1);
    const x = pz.view().x;
    const own = host.querySelector('#own')!;
    own.dispatchEvent(pointer('pointerdown', { clientX: 50, clientY: 50 }));
    surface.dispatchEvent(pointer('pointermove', { clientX: 150, clientY: 50 }));
    surface.dispatchEvent(pointer('pointerup', { clientX: 150, clientY: 50 }));
    expect(pz.view().x).toBe(x);
  });

  it('pinches with two fingers', async () => {
    const { surface, pz } = await setup(Host);
    const box = surface.getBoundingClientRect();
    const at = (dx: number): { clientX: number; clientY: number; pointerType: string } => ({ clientX: box.left + dx, clientY: box.top + 100, pointerType: 'touch' });
    surface.dispatchEvent(pointer('pointerdown', { ...at(100), pointerId: 1 }));
    surface.dispatchEvent(pointer('pointerdown', { ...at(200), pointerId: 2 }));
    surface.dispatchEvent(pointer('pointermove', { ...at(50), pointerId: 1 }));
    surface.dispatchEvent(pointer('pointermove', { ...at(250), pointerId: 2 }));
    expect(pz.view().k).toBeCloseTo(2);
    surface.dispatchEvent(pointer('pointerup', { ...at(50), pointerId: 1 }));
    surface.dispatchEvent(pointer('pointerup', { ...at(250), pointerId: 2 }));
  });

  it('has keys: + - 0 F, arrows pan on the surface itself, and a field inside keeps its keys', async () => {
    const { host, surface, pz } = await setup(Host);
    expect(surface.getAttribute('tabindex')).toBe('0');
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true, cancelable: true }));
    expect(pz.view().k).toBe(1.25);
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true, cancelable: true }));
    expect(pz.view().k).toBe(1);
    const x = pz.view().x;
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(pz.view().x).toBe(x - 48);
    const field = host.querySelector('#field')!;
    const typed = new KeyboardEvent('keydown', { key: '+', bubbles: true, cancelable: true });
    field.dispatchEvent(typed);
    expect(typed.defaultPrevented).toBe(false);
    const own = host.querySelector('#own')!;
    const arrow = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true });
    own.dispatchEvent(arrow);
    expect(pz.view().x).toBe(x - 48);
  });

  it('has a toolbar with named buttons that drive the view', async () => {
    const { fixture, surface, pz } = await setup(Host);
    const toolbar = surface.querySelector('[role="toolbar"]')!;
    expect(toolbar.getAttribute('aria-label')).toBe('View controls');
    const names = [...toolbar.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'));
    expect(names.slice(0, 4)).toEqual(['Zoom out', 'Zoom in', 'Fit to view', 'Actual size (100%)']);
    toolbar.querySelectorAll('button')[1].click();
    fixture.detectChanges();
    expect(pz.view().k).toBe(1.25);
  });

  it('takes its words from the translation, also when it changes', async () => {
    const { fixture, surface } = await setup(Host);
    TestBed.inject(Optimus).setTranslation({ aria: { oxPanZoomZoomIn: 'Inzoomen', oxPanZoomLabel: 'Weergave' } } as never);
    fixture.detectChanges();
    expect(surface.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toBe('Weergave');
    expect(surface.querySelectorAll('[role="toolbar"] button')[1].getAttribute('aria-label')).toBe('Inzoomen');
  });

  it('draws your controls and your overview in place of its own, and the keys still work', async () => {
    const { fixture, host, surface, pz } = await setup(Slots);
    expect(host.querySelector('[role="toolbar"]')).toBeNull();
    expect(host.querySelector('#overview')?.textContent).toBe('400');
    host.querySelector<HTMLElement>('#mine')!.click();
    fixture.detectChanges();
    expect(host.querySelector('#mine')?.textContent).toBe('125');
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: '-', bubbles: true, cancelable: true }));
    expect(pz.view().k).toBe(1);
  });

  it('can be left without a toolbar', async () => {
    const fixture = TestBed.createComponent(OxPanZoom);
    fixture.componentRef.setInput('controls', false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="toolbar"]')).toBeNull();
  });
});
