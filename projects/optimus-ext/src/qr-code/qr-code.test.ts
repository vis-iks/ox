import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OxQrCode } from './qr-code';
import { encodeQr } from './qr-encode';

function render(inputs: Record<string, unknown>): { host: HTMLElement; svg: SVGSVGElement | null } {
  const fixture = TestBed.createComponent(OxQrCode);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { host, svg: host.querySelector('svg') };
}

describe('OxQrCode', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is an image named by its label', () => {
    const { svg } = render({ value: 'https://example.com', label: 'QR code for the link' });
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('QR code for the link');
  });

  it('draws nothing for an empty or too long value', () => {
    expect(render({ value: '', label: 'x' }).svg).toBeNull();
    expect(render({ value: 'a'.repeat(5000), label: 'x' }).svg).toBeNull();
  });

  it('adds the quiet zone around the modules, 4 by default', () => {
    const size = encodeQr('hi').size;
    expect(render({ value: 'hi', label: 'x' }).svg?.getAttribute('viewBox')).toBe(`0 0 ${size + 8} ${size + 8}`);
    expect(render({ value: 'hi', label: 'x', quietZone: 2 }).svg?.getAttribute('viewBox')).toBe(`0 0 ${size + 4} ${size + 4}`);
  });

  it('draws one square per dark module', () => {
    const qr = encodeQr('hi');
    const dark = qr.modules.flat().filter(Boolean).length;
    const d = render({ value: 'hi', label: 'x' }).host.querySelector('.ox-qr-code-dark')?.getAttribute('d') ?? '';
    expect(d.split('M').length - 1).toBe(dark);
  });

  it('draws its modules dark on a light background', () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const { host } = render({ value: 'hi', label: 'x' });
    document.body.append(host);
    const fill = (part: string) => getComputedStyle(host.querySelector(`.ox-qr-code-${part}`) as Element).fill;
    const [light, dark] = [fill('light'), fill('dark')];
    host.remove();
    expect(light).toBe('rgb(255, 255, 255)');
    expect(dark).not.toBe(light);
  });

  it('level L gives a code no larger than M', () => {
    const text = 'x'.repeat(60);
    expect(encodeQr(text, 'L').size).toBeLessThanOrEqual(encodeQr(text, 'M').size);
  });

  it('has its class, the width from size, and takes pt', () => {
    const { host } = render({ value: 'hi', label: 'x', size: '6rem', pt: { svg: { 'data-x': '1' } } });
    expect(host.classList.contains('ox-qr-code')).toBe(true);
    expect(host.style.width).toBe('6rem');
    expect(host.querySelector('svg')?.getAttribute('data-x')).toBe('1');
  });
});

describe('encodeQr', () => {
  it('picks version 1 (21 modules) for a short text and grows with the text', () => {
    expect(encodeQr('hi').version).toBe(1);
    expect(encodeQr('hi').size).toBe(21);
    expect(encodeQr('x'.repeat(100)).version).toBeGreaterThan(3);
  });

  it('is a square with the finder pattern in three corners', () => {
    const { modules, size } = encodeQr('hello');
    expect(modules).toHaveLength(size);
    for (const [x, y] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
      expect(modules[y][x]).toBe(true);
      expect(modules[y + 3][x + 3]).toBe(true);
      expect(modules[y + 1][x + 1]).toBe(false);
    }
    expect(modules[size - 1][size - 1]).toBe(false);
  });

  it('is deterministic and handles UTF-8', () => {
    expect(encodeQr('é€').modules).toEqual(encodeQr('é€').modules);
    expect(encodeQr('é€').modules).not.toEqual(encodeQr('e').modules);
  });

  it('throws past version 40', () => {
    expect(() => encodeQr('a'.repeat(5000))).toThrow(RangeError);
  });
});
