import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxHoverCard } from './hover-card';

@Component({
  imports: [OxHoverCard],
  template: `<button [oxHoverCard]="on() ? card : null" oxHoverCardDelay="0" oxHoverCardCloseDelay="0" (onShow)="seen.push('show')" (onHide)="seen.push('hide')">Ada</button><ng-template #card>Designer</ng-template>`,
})
class Host {
  readonly on = signal(true);
  readonly seen: string[] = [];
}

describe('OxHoverCard', () => {
  const card = () => document.querySelector<HTMLElement>('.ox-hover-card');
  const point = (target: Element, type: string, pointerType = 'mouse') => target.dispatchEvent(new PointerEvent(type, { pointerType }));
  // The browser's own mouse rests in the corner of the page, over what is drawn there: only ours counts.
  const ignoreReal = (event: Event) => event.isTrusted && event.stopImmediatePropagation();
  beforeEach(() => ['pointerenter', 'pointerleave'].forEach((type) => addEventListener(type, ignoreReal, true)));
  afterEach(() => ['pointerenter', 'pointerleave'].forEach((type) => removeEventListener(type, ignoreReal, true)));

  async function render() {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    return { fixture, host: fixture.componentInstance, button: (fixture.nativeElement as HTMLElement).querySelector('button')! };
  }

  it('opens under the pointer, stays while it is in the card, and closes when it leaves', async () => {
    const { fixture, host, button } = await render();
    point(button, 'pointerenter');
    await vi.waitFor(() => expect(card()?.textContent).toBe('Designer'));
    await fixture.whenStable();
    expect(button.getAttribute('aria-describedby')).toBe(card()!.id);
    point(button, 'pointerleave');
    point(card()!, 'pointerenter');
    await new Promise((done) => setTimeout(done, 20));
    expect(card()).not.toBeNull();
    point(card()!, 'pointerleave');
    await vi.waitFor(() => expect(card()).toBeNull());
    expect(host.seen).toEqual(['show', 'hide']);
    fixture.destroy();
  });

  it('closes on Escape without letting a panel around it close too', async () => {
    const { fixture, button } = await render();
    point(button, 'pointerenter');
    await vi.waitFor(() => expect(card()).not.toBeNull());
    const outside = vi.fn();
    (fixture.nativeElement as HTMLElement).addEventListener('keydown', outside);
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(card()).toBeNull();
    expect(outside).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('opens for no finger, not without a card, and goes with its element', async () => {
    const { fixture, host, button } = await render();
    point(button, 'pointerenter', 'touch');
    host.on.set(false);
    await fixture.whenStable();
    point(button, 'pointerenter');
    await new Promise((done) => setTimeout(done, 20));
    expect(card()).toBeNull();
    host.on.set(true);
    await fixture.whenStable();
    point(button, 'pointerenter');
    await vi.waitFor(() => expect(card()).not.toBeNull());
    host.on.set(false);
    await fixture.whenStable();
    expect(card()).toBeNull();
    host.on.set(true);
    await fixture.whenStable();
    point(button, 'pointerenter');
    await vi.waitFor(() => expect(card()).not.toBeNull());
    fixture.destroy();
    expect(card()).toBeNull();
  });
});
