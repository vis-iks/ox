import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus, provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { NEW_ITEMS_PILL_TRANSLATION_KEYS, OxNewItemsPill } from './new-items-pill';
import { keepScrollAnchor } from './scroll-anchor';

function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxNewItemsPill);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('OxNewItemsPill', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is hidden at zero and shows a button from one', () => {
    expect(render({ count: 0 }).host.querySelector('button')).toBeNull();
    const { host } = render({ count: 3 });
    expect(host.querySelector('button')?.textContent).toContain('3 new');
    expect(host.querySelector('[aria-live="polite"]')).not.toBeNull();
  });

  it('says what it is given, with the count filled in', () => {
    const { host } = render({ count: 12, label: 'New posts: {count}' });
    expect(host.querySelector('button')?.textContent).toContain('New posts: 12');
  });

  it('asks the page to show the items when pressed', () => {
    const { fixture, host } = render({ count: 2 });
    let shown = 0;
    fixture.componentInstance.onShow.subscribe(() => shown++);
    host.querySelector('button')?.click();
    expect(shown).toBe(1);
  });

  it("takes its default label from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ [NEW_ITEMS_PILL_TRANSLATION_KEYS.label]: '{count} nieuw' } as never);
    const { fixture, host } = render({ count: 4 });
    expect(host.querySelector('button')?.textContent).toContain('4 nieuw');
    config.setTranslation({ [NEW_ITEMS_PILL_TRANSLATION_KEYS.label]: '{count} fresh' } as never);
    fixture.detectChanges();
    expect(host.querySelector('button')?.textContent).toContain('4 fresh');
  });

  it('floats at the top of a scrolling parent, pushed by offset', () => {
    @Component({
      imports: [OxNewItemsPill],
      template: `<div class="scroller" style="height: 100px; overflow: auto">
        <ox-new-items-pill [count]="1" [offset]="offset()" />
        <div style="height: 400px"></div>
      </div>`,
    })
    class Host {
      readonly offset = signal('2rem');
    }
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    const pill = fixture.nativeElement.querySelector('ox-new-items-pill') as HTMLElement;
    expect(getComputedStyle(pill).position).toBe('sticky');
    expect(pill.offsetHeight).toBe(0);
    expect((fixture.nativeElement.querySelector('[aria-live]') as HTMLElement).style.paddingTop).toBe('2rem');
    fixture.nativeElement.remove();
  });

  it('passes attributes through to an element with pt', () => {
    expect(render({ count: 1, pt: { float: { 'data-test': 'float' } } }).host.querySelector('.ox-new-items-pill-float')?.getAttribute('data-test')).toBe('float');
  });
});

describe('keepScrollAnchor', () => {
  it('puts the first visible item back where it was after items are inserted above', () => {
    const scroller = document.createElement('div');
    scroller.style.cssText = 'height: 100px; overflow: auto; position: relative';
    for (let i = 0; i < 20; i++) {
      const item = document.createElement('div');
      item.className = 'item';
      item.style.height = '40px';
      item.textContent = `item ${i}`;
      scroller.append(item);
    }
    document.body.append(scroller);
    scroller.scrollTop = 130;
    const anchor = scroller.querySelectorAll('.item')[3] as HTMLElement;
    const before = anchor.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    const restore = keepScrollAnchor(scroller, '.item');
    for (let i = 0; i < 3; i++) {
      const item = document.createElement('div');
      item.className = 'item';
      item.style.height = '40px';
      scroller.prepend(item);
    }
    restore();
    expect(Math.round(anchor.getBoundingClientRect().top - scroller.getBoundingClientRect().top)).toBe(Math.round(before));
    scroller.remove();
  });

  it('does nothing at the top of the list', () => {
    const scroller = document.createElement('div');
    document.body.append(scroller);
    expect(keepScrollAnchor(scroller, '.item')()).toBeUndefined();
    scroller.remove();
  });
});
