import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { IMAGE_CROPPER_TRANSLATION_KEYS, OxImageCropper } from './image-cropper';
import { imageCropCentre, imageCropRect } from './image-cropper-geometry';

describe('imageCropRect', () => {
  it('shows the whole short side at zoom 1, centred, for a square window', () => {
    expect(imageCropRect(400, 200, 1, { x: 200, y: 100 })).toEqual({ x: 100, y: 0, width: 200, height: 200 });
  });

  it('zooms in around the centre', () => {
    expect(imageCropRect(400, 200, 2, { x: 200, y: 100 })).toEqual({ x: 150, y: 50, width: 100, height: 100 });
  });

  it('never leaves the picture', () => {
    expect(imageCropRect(400, 200, 2, { x: 0, y: 0 })).toEqual({ x: 0, y: 0, width: 100, height: 100 });
    expect(imageCropRect(400, 200, 2, { x: 999, y: 999 })).toEqual({ x: 300, y: 100, width: 100, height: 100 });
  });

  it('clamps the zoom and survives a tiny picture', () => {
    expect(imageCropRect(100, 100, 0.2, { x: 50, y: 50 }).width).toBe(100);
    expect(imageCropRect(100, 100, 99, { x: 50, y: 50 }).width).toBeCloseTo(100 / 6);
    expect(imageCropRect(100, 100, 99, { x: 50, y: 50 }, 1, 2).width).toBe(50);
    expect(imageCropRect(0, 0, 1, { x: 0, y: 0 })).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });

  it('fits a wide window into a tall picture and a tall one into a wide picture', () => {
    expect(imageCropRect(300, 600, 1, { x: 150, y: 300 }, 2)).toEqual({ x: 0, y: 225, width: 300, height: 150 });
    expect(imageCropRect(600, 300, 1, { x: 300, y: 150 }, 0.5)).toEqual({ x: 225, y: 0, width: 150, height: 300 });
  });

  it('round-trips its centre', () => {
    expect(imageCropCentre(imageCropRect(400, 200, 2, { x: 123, y: 80 }))).toEqual({ x: 123, y: 80 });
  });
});

async function picture(width: number, height: number): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="teal"/></svg>`)}`;
  await image.decode();
  return image;
}

async function render(inputs: Record<string, unknown> = {}) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(OxImageCropper);
  const image = await picture(400, 200);
  fixture.componentRef.setInput('image', image);
  fixture.componentRef.setInput('src', image.src);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const view = host.querySelector<HTMLElement>('.ox-image-cropper-view')!;
  return { fixture, host, view, cropper: fixture.componentInstance };
}

describe('OxImageCropper', () => {
  it('starts with the whole short side under the window', async () => {
    const { cropper, view, host } = await render();
    expect(cropper.rect()).toEqual({ x: 100, y: 0, width: 200, height: 200 });
    expect(view.getAttribute('role')).toBe('group');
    expect(view.getAttribute('aria-label')).toMatch(/Crop the picture/);
    expect(host.classList.contains('ox-image-cropper-circle')).toBe(true);
    expect(host.style.getPropertyValue('--ox-image-cropper-width')).toBe('224px');
  });

  it('sizes a rectangular window by its aspect and crops in that aspect', async () => {
    const { cropper, host } = await render({ shape: 'rect', aspect: 2 });
    expect(host.classList.contains('ox-image-cropper-circle')).toBe(false);
    expect(host.style.getPropertyValue('--ox-image-cropper-height')).toBe('112px');
    expect(cropper.rect()).toEqual({ x: 0, y: 0, width: 400, height: 200 });
  });

  it('zooms with + and - and the wheel, and emits the new rect', async () => {
    const { fixture, view, cropper } = await render();
    const emitted: number[] = [];
    cropper.onChange.subscribe((r) => emitted.push(r.width));
    view.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }));
    expect(cropper.zoom()).toBeCloseTo(1.15);
    view.dispatchEvent(new KeyboardEvent('keydown', { key: '-', bubbles: true }));
    expect(cropper.zoom()).toBeCloseTo(1);
    view.dispatchEvent(new WheelEvent('wheel', { deltaY: -400, cancelable: true, bubbles: true }));
    expect(cropper.zoom()).toBeGreaterThan(1.5);
    expect(emitted).toHaveLength(3);
    fixture.detectChanges();
  });

  it('pans with the arrow keys and by dragging, never past the picture', async () => {
    const { cropper, view } = await render({ zoom: 2 });
    const start = cropper.rect();
    view.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(cropper.rect().x).toBeGreaterThan(start.x);
    view.setPointerCapture = () => undefined;
    view.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 0, clientX: 0, clientY: 0, bubbles: true }));
    view.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 5000, clientY: 5000, bubbles: true }));
    view.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
    expect(cropper.rect().x).toBe(0);
    expect(cropper.rect().y).toBe(0);
  });

  it('starts over for a new picture', async () => {
    const { fixture, cropper } = await render();
    cropper.zoom.set(3);
    fixture.componentRef.setInput('image', await picture(100, 100));
    fixture.detectChanges();
    expect(cropper.zoom()).toBe(1);
    expect(cropper.rect()).toEqual({ x: 0, y: 0, width: 100, height: 100 });
  });

  it("takes its texts from Optimus's translation, and from inputs first", async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(OxImageCropper);
    TestBed.inject(Optimus).setTranslation({
      aria: { [IMAGE_CROPPER_TRANSLATION_KEYS.label]: 'Snijd bij', [IMAGE_CROPPER_TRANSLATION_KEYS.zoom]: 'Zoom nl' },
    } as never);
    fixture.componentRef.setInput('zoomLabel', 'Vergroten');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-image-cropper-view')?.getAttribute('aria-label')).toBe('Snijd bij');
    expect(host.querySelector('[role="slider"]')?.getAttribute('aria-label')).toBe('Vergroten');
  });
});
