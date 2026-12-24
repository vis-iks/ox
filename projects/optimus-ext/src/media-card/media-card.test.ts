import { TestBed } from '@angular/core/testing';
import { OxMediaCard } from './media-card';

describe('OxMediaCard', () => {
  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxMediaCard);
    for (const [name, value] of Object.entries({ title: 'Boats', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('is a link with an address and a button without one, and reports both', () => {
    const { host } = render({ href: '#boats' });
    expect(host.querySelector('a')!.getAttribute('href')).toBe('#boats');
    const { fixture, host: other } = render();
    const opened = vi.fn();
    fixture.componentInstance.onOpen.subscribe(opened);
    other.querySelector('button')!.click();
    expect(opened).toHaveBeenCalledOnce();
  });

  it('shows the mark, who made it and how far you got, and nothing for what is not known', () => {
    const { host } = render({ badge: 'Live', live: true, owner: 'Ada', detail: '3 watching', progress: 0.25 });
    expect(host.querySelector('.ox-media-card-live')!.textContent).toBe('Live');
    expect([...host.querySelectorAll('.ox-media-card-detail')].map((line) => line.textContent)).toEqual(['Ada', '3 watching']);
    expect(host.querySelector<HTMLElement>('.ox-media-card-progress-value')!.style.width).toBe('25%');
    expect(render().host.querySelector('.ox-media-card-badge, .ox-media-card-detail, .ox-media-card-progress, img')).toBeNull();
  });
});
