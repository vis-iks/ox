import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { GalleriaModule } from '@openng/optimus-ui/galleria';
import { OxStoryPaging, STORY_PAGING_PT, STORY_PAGING_TRANSLATION_KEYS } from './story-paging';

@Component({
  imports: [GalleriaModule, OxStoryPaging],
  template: `
    <p-galleria oxStoryPaging [pt]="pt" [value]="items()" [(activeIndex)]="index" [oxStoryPagingKeyboard]="keyboard()">
      <ng-template #item let-item>
        <span class="slide">{{ item }}</span>
        <button type="button" class="inner" [attr.aria-label]="label"></button>
      </ng-template>
    </p-galleria>
  `,
})
class Host {
  readonly items = signal([0, 1, 2]);
  readonly index = signal(0);
  readonly keyboard = signal(true);
  readonly pt = STORY_PAGING_PT;
  readonly label = 'open';
}

function render(): { fixture: ReturnType<typeof TestBed.createComponent<Host>>; root: HTMLElement } {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = (fixture.nativeElement as HTMLElement).querySelector('p-galleria') as HTMLElement;
  root.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) });
  return { fixture, root };
}

async function settle(fixture: ReturnType<typeof TestBed.createComponent<Host>>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function tap(root: HTMLElement, x: number, target: Element = root): void {
  target.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: 10, bubbles: true }));
  target.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: 10, bubbles: true }));
}

function slide(root: HTMLElement): string {
  return root.querySelector('.slide')?.textContent?.trim() ?? '';
}

describe('OxStoryPaging', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a plain pager: one bar per item, none of the thumbnails or item arrows', async () => {
    const { fixture, root } = render();
    await settle(fixture);
    expect(root.classList).toContain('ox-story-paging');
    expect(root.querySelectorAll('.p-galleria-indicator').length).toBe(3);
    expect(root.querySelector('.p-galleria-thumbnails')).toBeNull();
    expect(root.querySelector('.p-galleria-prev-button')).toBeNull();
    expect(slide(root)).toBe('0');
  });

  it('pages forward on a tap on the right half and back on the left, stopping at the ends', async () => {
    const { fixture, root } = render();
    await settle(fixture);
    tap(root, 150);
    await settle(fixture);
    expect(slide(root)).toBe('1');
    expect(fixture.componentInstance.index()).toBe(1);
    tap(root, 20);
    tap(root, 20);
    await settle(fixture);
    expect(slide(root)).toBe('0');
    expect(fixture.componentInstance.index()).toBe(0);
  });

  it('does not page on a drag, or on a tap on a link inside the item', async () => {
    const { fixture, root } = render();
    await settle(fixture);
    root.dispatchEvent(new PointerEvent('pointerdown', { clientX: 150, clientY: 10, bubbles: true }));
    root.dispatchEvent(new PointerEvent('pointerup', { clientX: 190, clientY: 10, bubbles: true }));
    tap(root, 150, root.querySelector('.inner') as Element);
    await settle(fixture);
    expect(slide(root)).toBe('0');
  });

  it('pages with the arrow keys, takes focus, and announces the position', async () => {
    const { fixture, root } = render();
    await settle(fixture);
    expect(root.getAttribute('tabindex')).toBe('0');
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle(fixture);
    expect(slide(root)).toBe('1');
    expect(root.querySelector('.ox-story-paging-live')?.textContent).toBe('2 / 3');
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    await settle(fixture);
    expect(slide(root)).toBe('0');
  });

  it('leaves the arrow keys alone when keyboard is off', async () => {
    const { fixture, root } = render();
    fixture.componentInstance.keyboard.set(false);
    await settle(fixture);
    expect(root.hasAttribute('tabindex')).toBe(false);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle(fixture);
    expect(slide(root)).toBe('0');
  });

  it('takes the bars out of the tab order and the accessibility tree with STORY_PAGING_PT', async () => {
    const { fixture, root } = render();
    await settle(fixture);
    expect(root.querySelector('.p-galleria-indicator-list')?.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.p-galleria-indicator')?.getAttribute('tabindex')).toBe('-1');
  });

  it('fills the bars up to the current one: the bars after it are the dim ones', async () => {
    const { fixture, root } = render();
    tap(root, 150);
    await settle(fixture);
    const bars = [...root.querySelectorAll('.p-galleria-indicator')];
    expect(bars.map((bar) => bar.getAttribute('data-p-active'))).toEqual(['false', 'true', 'false']);
  });

  it('speaks its position text from translation.aria', async () => {
    TestBed.configureTestingModule({});
    const { fixture, root } = render();
    TestBed.inject(Optimus).setTranslation({ aria: { [STORY_PAGING_TRANSLATION_KEYS.position]: 'Foto {n} van {count}' } } as never);
    await settle(fixture);
    tap(root, 150);
    await settle(fixture);
    expect(root.querySelector('.ox-story-paging-live')?.textContent).toBe('Foto 2 van 3');
  });
});
