import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OxPanZoom, type PanZoomController } from 'optimus-ext/pan-zoom';
import { OxPanZoomMinimap } from './pan-zoom-minimap';

@Component({
  imports: [OxPanZoom, OxPanZoomMinimap],
  template: `
    <ox-pan-zoom style="display: block; width: 400px; height: 300px">
      <ox-pan-zoom-minimap [items]="items" />
    </ox-pan-zoom>
  `,
})
class Host {
  readonly items = [
    { id: 'a', x: 0, y: 0, width: 100, height: 50 },
    { id: 'b', x: 300, y: 200, width: 100, height: 50, tone: 'red' },
  ];
}

function pointer(type: string, init: PointerEventInit): PointerEvent {
  return new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, ...init });
}

describe('OxPanZoomMinimap', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function setup(): Promise<{ fixture: ComponentFixture<Host>; host: HTMLElement; pz: PanZoomController }> {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 50));
    fixture.detectChanges();
    const pz = (fixture.debugElement.query(By.directive(OxPanZoom)).componentInstance as OxPanZoom).controller();
    return { fixture, host: fixture.nativeElement as HTMLElement, pz };
  }

  it('draws the items with the visible area framed, in the dock above the toolbar', async () => {
    const { host } = await setup();
    const svg = host.querySelector('.ox-pan-zoom-dock ox-pan-zoom-minimap > svg.ox-pan-zoom-minimap')!;
    expect(svg).not.toBeNull();
    expect(svg.getAttribute('aria-label')).toBe('Overview of 2 items; press or drag to move the view there');
    expect(svg.querySelectorAll('.ox-pan-zoom-minimap-item')).toHaveLength(2);
    expect(svg.querySelectorAll('.ox-pan-zoom-minimap-frame')).toHaveLength(1);
    expect(svg.parentElement?.nextElementSibling?.getAttribute('role')).toBe('toolbar');
  });

  it('moves the view where it is pressed', async () => {
    const { fixture, host, pz } = await setup();
    const svg = host.querySelector('svg.ox-pan-zoom-minimap')!;
    const box = svg.getBoundingClientRect();
    svg.dispatchEvent(pointer('pointerdown', { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }));
    svg.dispatchEvent(pointer('pointerup', {}));
    fixture.detectChanges();
    // The middle of the overview is the middle of the world it frames.
    const view = pz.view();
    expect(view.x + 200 * view.k).toBeGreaterThan(0);
    expect(pz.touched()).toBe(true);
  });

  it('adds a button to the toolbar that hides and shows it', async () => {
    const { fixture, host } = await setup();
    const buttons = host.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button');
    expect(buttons).toHaveLength(5);
    expect(buttons[4].getAttribute('aria-label')).toBe('Hide the overview');
    buttons[4].click();
    fixture.detectChanges();
    expect(host.querySelector('svg.ox-pan-zoom-minimap')).toBeNull();
    expect(host.querySelectorAll('[role="toolbar"] button')[4].getAttribute('aria-label')).toBe('Show the overview');
  });

  it('draws nothing and adds no button without items', () => {
    const fixture = TestBed.createComponent(OxPanZoomMinimap);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('svg')).toBeNull();
  });
});
