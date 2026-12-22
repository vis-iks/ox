import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OX_PAGE_LAYOUT_IMPORTS, type PageLayoutNarrow } from './page-layout';

@Component({
  imports: [OX_PAGE_LAYOUT_IMPORTS],
  template: `
    <div style="display: flex; flex-direction: column; width: 900px; height: 400px">
      <ox-page-layout [narrow]="narrow()" [narrowQuery]="query()" [(view)]="view" [sideHidden]="hidden()">
        <aside oxPageSide><p style="min-height: 900px">List</p></aside>
        @if (detail()) {
          <section oxPageDetail>Item</section>
        }
        <div oxPageMain flush><button type="button" oxPageBack aria-label="Back"></button>Main</div>
      </ox-page-layout>
    </div>
  `,
})
class Host {
  readonly narrow = signal<PageLayoutNarrow>('stack');
  readonly query = signal('not all');
  readonly view = signal<'side' | 'main'>('side');
  readonly hidden = signal(false);
  readonly detail = signal(false);
}

async function render(setup: (host: Host) => void = () => undefined) {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const find = (css: string) => el.querySelector(css) as HTMLElement;
  return { fixture, host: fixture.componentInstance, find, box: (css: string) => find(css).getBoundingClientRect() };
}

describe('OxPageLayout', () => {
  it('puts side, item and main beside each other, each as high as the page', async () => {
    const { box, find } = await render((h) => h.detail.set(true));
    expect(box('aside').width).toBe(272);
    expect(box('section').left).toBe(box('aside').right);
    expect(box('[oxPageMain]').left).toBe(box('section').right);
    expect(box('aside').height).toBe(400);
    expect(find('aside').scrollHeight).toBeGreaterThan(400);
    expect(getComputedStyle(find('[oxPageBack]')).display).toBe('none');
  });

  it('takes the side away', async () => {
    const { box, find } = await render((h) => h.hidden.set(true));
    expect(getComputedStyle(find('aside')).display).toBe('none');
    expect(box('[oxPageMain]').width).toBe(900);
  });

  it('in a narrow window stacks them, the open item in the place of the list', async () => {
    const { fixture, host, box, find } = await render((h) => h.query.set('all'));
    expect(box('[oxPageMain]').top).toBe(box('aside').bottom);
    expect(box('aside').height).toBe(224);
    host.detail.set(true);
    await fixture.whenStable();
    expect(getComputedStyle(find('aside')).display).toBe('none');
  });

  it('or shows one at a time, with a way back', async () => {
    const { fixture, host, box, find } = await render((h) => (h.query.set('all'), h.narrow.set('one')));
    expect(box('aside').height).toBe(400);
    expect(getComputedStyle(find('[oxPageMain]')).display).toBe('none');
    host.view.set('main');
    await fixture.whenStable();
    expect(getComputedStyle(find('aside')).display).toBe('none');
    find('[oxPageBack]').click();
    expect(host.view()).toBe('side');
  });

  it('or puts the main part first', async () => {
    const { box } = await render((h) => (h.query.set('all'), h.narrow.set('main-first')));
    expect(box('[oxPageMain]').height).toBe(352);
    expect(box('aside').top).toBeGreaterThanOrEqual(box('[oxPageMain]').bottom);
  });
});
