import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Optimus } from '@openng/optimus-ui/config';
import { OxSideSheet, OxSideSheetHead } from './side-sheet';
import { PEEK_PX, closesSheet, dragHeight, nearestSnap, snapHeight, stepSnap } from './side-sheet-model';

@Component({
  imports: [OxSideSheet, OxSideSheetHead],
  template: `
    <div style="position: relative; height: 600px; width: 400px">
      <ox-side-sheet [title]="'Places'" [phone]="phone()" [(folded)]="folded" [foldable]="foldable()" [showing]="showing()" closable (onClose)="closed = closed + 1" (onHeight)="height = $event">
        <p [style.min-height.px]="showing() ? 2000 : null">{{ 'Body' }}</p>
        @if (own()) {
          <ng-template oxSideSheetHead let-view><input [attr.aria-label]="'Search'" [value]="view.title" /></ng-template>
        }
      </ox-side-sheet>
    </div>
  `,
})
class Host {
  readonly phone = signal(false);
  readonly folded = signal(false);
  readonly own = signal(false);
  readonly foldable = signal(true);
  readonly showing = signal<string | null>(null);
  closed = 0;
  height = -1;
}

describe('side sheet model', () => {
  it('rests at the peek, half or nearly all of its frame', () => {
    expect([snapHeight('peek', 600), snapHeight('half', 600), snapHeight('full', 600)]).toEqual([PEEK_PX, 300, 552]);
    expect(nearestSnap(100, 600)).toBe('peek');
    expect(nearestSnap(280, 600)).toBe('half');
    expect(nearestSnap(500, 600)).toBe('full');
  });

  it('steps through the snaps and stays in range', () => {
    expect([stepSnap('peek', 1), stepSnap('full', 1), stepSnap('full', -2), stepSnap('half', -5)]).toEqual(['half', 'full', 'peek', 'peek']);
  });

  it('keeps a drag between the peek and the full height', () => {
    expect([dragHeight(300, 50, 600), dragHeight(300, -500, 600), dragHeight(300, 900, 600)]).toEqual([350, PEEK_PX, 552]);
  });
});

describe('OxSideSheet', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: HTMLElement;
  const sheet = (): HTMLElement => host.querySelector('ox-side-sheet') as HTMLElement;

  beforeEach(() => {
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('is a named region with a title, Close and a fold button on a desktop', () => {
    expect(sheet().getAttribute('role')).toBe('region');
    expect(sheet().getAttribute('aria-label')).toBe('Places');
    expect(host.querySelector('h2')?.textContent).toBe('Places');
    expect(host.querySelector('.ox-side-sheet-grip')).toBeNull();
    const buttons = [...host.querySelectorAll('button')];
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['Close', 'Fold the panel']);
    buttons[0].click();
    expect(fixture.componentInstance.closed).toBe(1);
    buttons[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.folded()).toBe(true);
    expect(sheet().classList).toContain('ox-side-sheet-folded');
  });

  it('leaves the fold button out, and focuses the panel under a head of your own', () => {
    fixture.componentInstance.foldable.set(false);
    fixture.componentInstance.own.set(true);
    fixture.detectChanges();
    expect(host.querySelector('button[aria-label="Fold the panel"]')).toBeNull();
    expect(sheet().getAttribute('aria-label')).toBe('Places');
    fixture.debugElement.query(By.directive(OxSideSheet)).componentInstance.focusTitle();
    expect(document.activeElement).toBe(sheet());
  });

  it('is a bottom sheet on a phone that steps with the keyboard and tells how high it is', () => {
    fixture.componentInstance.phone.set(true);
    fixture.componentInstance.folded.set(true);
    fixture.detectChanges();
    expect(sheet().style.height).toBe(`${PEEK_PX}px`);
    expect(host.querySelector('.ox-side-sheet-body')?.hasAttribute('inert')).toBe(true);
    const grip = host.querySelector<HTMLElement>('.ox-side-sheet-grip') as HTMLElement;
    grip.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.folded()).toBe(false);
    expect(sheet().style.height).toBe('300px');
    expect(fixture.componentInstance.height).toBe(300);
    grip.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    fixture.detectChanges();
    expect(sheet().style.height).toBe('552px');
    expect(grip.getAttribute('aria-expanded')).toBe('true');
  });

  it('asks to close on Escape inside it, but not while typing or when something else took the key', () => {
    const escape = (target: Element): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };
    expect(escape(host.querySelector('h2')!).defaultPrevented).toBe(true);
    expect(fixture.componentInstance.closed).toBe(1);
    fixture.componentInstance.own.set(true);
    fixture.detectChanges();
    escape(host.querySelector('input')!);
    escape(document.body);
    expect(fixture.componentInstance.closed).toBe(1);
    expect(closesSheet({ key: 'Escape', defaultPrevented: true, target: sheet() })).toBe(false);
  });

  it('draws the head you give it and takes its words from the translation', () => {
    fixture.componentInstance.own.set(true);
    fixture.detectChanges();
    expect(host.querySelector('h2')).toBeNull();
    expect(host.querySelector<HTMLInputElement>('input')?.value).toBe('Places');
    TestBed.inject(Optimus).setTranslation({ aria: { oxSideSheetClose: 'Sluiten' } } as never);
    TestBed.tick();
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('Sluiten');
  });

  it('starts something new at its top, and goes back to where you were', async () => {
    const show = async (id: string): Promise<number> => {
      fixture.componentInstance.showing.set(id);
      await fixture.whenStable();
      return body.scrollTop;
    };
    const body = host.querySelector('.ox-side-sheet-body') as HTMLElement;
    body.style.maxHeight = '200px';
    await show('list');
    body.scrollTop = 300;
    body.dispatchEvent(new Event('scroll'));
    expect(await show('detail')).toBe(0);
    expect(await show('list')).toBe(300);
  });

  it('moves the focus to the title', () => {
    fixture.componentInstance.own.set(false);
    fixture.detectChanges();
    host.querySelector<HTMLElement>('ox-side-sheet')?.querySelector('h2');
    (fixture.debugElement.query((e) => e.componentInstance instanceof OxSideSheet).componentInstance as OxSideSheet).focusTitle();
    expect(document.activeElement?.tagName).toBe('H2');
  });
});
