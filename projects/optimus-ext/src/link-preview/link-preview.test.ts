import { TestBed } from '@angular/core/testing';
import { OxLinkPreview } from './link-preview';
import { firstLink, siteOf } from './link-preview-model';

describe('the model of the link preview', () => {
  it('names a site without www, and leaves what is no address', () => {
    expect([siteOf('https://www.example.com/a?b'), siteOf('http://news.example.org'), siteOf('nothing')]).toEqual(['example.com', 'news.example.org', 'nothing']);
  });
  it('finds the first link without the full stop after it', () => {
    expect(firstLink('See (https://example.com/a). And https://b.nl')).toBe('https://example.com/a');
    expect(firstLink('No link, not even example.com')).toBeNull();
  });
});

describe('OxLinkPreview', () => {
  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxLinkPreview);
    for (const [name, value] of Object.entries({ href: 'https://www.example.com/dunes', title: 'The dunes', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('is one link in a new tab, with only what is known', () => {
    const { host } = render();
    const link = host.querySelector('a')!;
    expect([link.target, link.rel]).toEqual(['_blank', 'noopener noreferrer']);
    expect(link.textContent?.replace(/\s+/g, ' ').trim()).toBe('example.com The dunes');
    expect(host.querySelector('img, button')).toBeNull();
  });

  it('can be taken away', () => {
    const { fixture, host } = render({ closable: true, image: 'data:,', layout: 'stack' });
    const closed = vi.fn();
    fixture.componentInstance.onClose.subscribe(closed);
    const button = host.querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Remove the preview of The dunes');
    button.click();
    expect(closed).toHaveBeenCalledOnce();
    expect(host.classList).toContain('ox-link-preview-stack');
  });
});
