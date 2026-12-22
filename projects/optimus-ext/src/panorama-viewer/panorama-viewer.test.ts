import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxPanoramaViewer, PANORAMA_VIEWER_TRANSLATION_KEYS } from './panorama-viewer';

const SRC = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%222%22 height=%221%22/%3E';

/** A WebGL stand-in that accepts every call, so the keyboard and output paths run without a GPU. */
function fakeGl(canvas: HTMLCanvasElement): WebGLRenderingContext {
  return new Proxy({} as WebGLRenderingContext, {
    get: (_t, key) => (key === 'canvas' ? canvas : key === 'getExtension' ? () => null : () => ({})),
  });
}

function render(inputs: Record<string, unknown>, webgl: 'fake' | 'none' = 'fake') {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, type: string) {
    return type === 'webgl' && webgl === 'fake' ? (fakeGl(this) as never) : null;
  } as never);
  const fixture = TestBed.createComponent(OxPanoramaViewer);
  for (const [name, value] of Object.entries({ src: null, alt: 'Main street', ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, canvas: host.querySelector('canvas') as HTMLCanvasElement | null };
}

const press = (canvas: HTMLElement, key: string, init: KeyboardEventInit = {}): void => {
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
};

describe('OxPanoramaViewer', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => vi.restoreAllMocks());

  it('is a focusable image with the alt and the hint as its spoken label', () => {
    const { canvas } = render({});
    expect(canvas?.getAttribute('role')).toBe('img');
    expect(canvas?.tabIndex).toBe(0);
    expect(canvas?.getAttribute('aria-label')).toBe('Main street — Drag or use the arrow keys to look around; + and − zoom.');
  });

  it("takes its hint from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [PANORAMA_VIEWER_TRANSLATION_KEYS.hint]: 'Sleep om rond te kijken' } } as never);
    const { fixture, canvas } = render({});
    expect(canvas?.getAttribute('aria-label')).toBe('Main street — Sleep om rond te kijken');
    config.setTranslation({ aria: { [PANORAMA_VIEWER_TRANSLATION_KEYS.hint]: 'Drag to look' } } as never);
    fixture.detectChanges();
    expect(canvas?.getAttribute('aria-label')).toBe('Main street — Drag to look');
    expect(canvas?.title).toBe('Drag to look');
  });

  it('starts at the heading, or at the azimuth of the image when there is none', () => {
    expect(render({ heading: 90 }).host.querySelector('.ox-panorama-viewer-compass')?.textContent).toBe('E 90°');
    TestBed.resetTestingModule();
    expect(render({ azimuth: 180 }).host.querySelector('.ox-panorama-viewer-compass')?.textContent).toBe('S 180°');
  });

  it('turns with the arrow keys, wraps around north, and reports the heading', () => {
    const { fixture, host, canvas } = render({});
    const headings: number[] = [];
    fixture.componentInstance.headingChange.subscribe((h) => headings.push(h));
    press(canvas!, 'ArrowRight');
    press(canvas!, 'ArrowRight', { shiftKey: true });
    press(canvas!, 'ArrowLeft', { shiftKey: true });
    press(canvas!, 'ArrowLeft');
    press(canvas!, 'ArrowLeft');
    expect(headings).toEqual([10, 40, 10, 0, 350]);
    fixture.detectChanges();
    expect(host.querySelector('.ox-panorama-viewer-compass')?.textContent).toBe('N 350°');
  });

  it('ignores keys that do not look around, and lets them bubble', () => {
    const { fixture, canvas } = render({});
    const headings: number[] = [];
    fixture.componentInstance.headingChange.subscribe((h) => headings.push(h));
    const event = new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true });
    canvas!.dispatchEvent(event);
    expect(headings).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  it('zooms with + and −, and with the wheel, within limits, without moving the heading', () => {
    const { fixture, canvas } = render({});
    const look = () => (fixture.componentInstance as unknown as { look(): { fov: number; heading: number } }).look();
    press(canvas!, '+');
    expect(look().fov).toBe(70);
    press(canvas!, '-');
    press(canvas!, '-');
    expect(look().fov).toBe(80);
    for (let i = 0; i < 20; i++) canvas!.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
    expect(look().fov).toBe(100);
    for (let i = 0; i < 30; i++) press(canvas!, '=');
    expect(look().fov).toBe(30);
    expect(look().heading).toBe(0);
  });

  it('limits looking up and down to 85 degrees', () => {
    const { fixture, canvas } = render({});
    const pitch = () => (fixture.componentInstance as unknown as { look(): { pitch: number } }).look().pitch;
    for (let i = 0; i < 30; i++) press(canvas!, 'ArrowUp');
    expect(pitch()).toBe(85);
    for (let i = 0; i < 60; i++) press(canvas!, 'ArrowDown');
    expect(pitch()).toBe(-85);
  });

  it('shows a flat photo as an image, with no canvas', () => {
    const { host, canvas } = render({ src: SRC, panorama: false });
    expect(canvas).toBeNull();
    const img = host.querySelector('img.ox-panorama-viewer-image');
    expect(img?.getAttribute('alt')).toBe('Main street');
    expect(host.classList).toContain('ox-panorama-viewer-flat');
  });

  it('degrades to the flat picture where WebGL is missing', () => {
    const { fixture, host } = render({ src: SRC }, 'none');
    fixture.detectChanges();
    expect(host.querySelector('canvas')).toBeNull();
    expect(host.querySelector('img.ox-panorama-viewer-image')).not.toBeNull();
    expect(host.classList).toContain('ox-panorama-viewer-flat');
    expect(fixture.componentInstance.sphere()).toBe(false);
  });

  it('carries its class on the host and passes attributes through with pt', () => {
    const { host, canvas } = render({ pt: { canvas: { 'data-test': 'pano' } } });
    expect(host.classList).toContain('ox-panorama-viewer');
    expect(host.classList).not.toContain('ox-panorama-viewer-flat');
    expect(canvas?.getAttribute('data-test')).toBe('pano');
  });
});
