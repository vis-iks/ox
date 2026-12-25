import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Popover } from '@openng/optimus-ui/popover';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OxFocusBack } from './focus-back';

@Component({
  imports: [OxFocusBack, Popover],
  template: `
    <button type="button" id="open" (click)="popover.toggle($event)">Open</button>
    <button type="button" id="beside">Beside</button>
    <p-popover #popover appendTo="body"><button type="button" id="pick" (click)="popover.hide()">Pick</button></p-popover>
  `,
})
class Host {
  readonly popover = viewChild.required(Popover);
}

describe('OxFocusBack', () => {
  let hidden: () => boolean;
  const button = (id: string) => document.getElementById(id)!;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    button('open').focus();
    button('open').click();
    await vi.waitFor(() => expect(button('pick')).toBeTruthy());
    button('pick').focus();
    let done = false;
    fixture.componentInstance.popover().onHide.subscribe(() => (done = true));
    hidden = () => done;
  });
  afterEach(() => TestBed.resetTestingModule());

  it('gives the focus back after Escape', async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await vi.waitFor(() => expect(hidden()).toBe(true));
    expect(document.activeElement).toBe(button('open'));
  });

  it('gives the focus back after a pick inside', async () => {
    button('pick').click();
    await vi.waitFor(() => expect(hidden()).toBe(true));
    expect(document.activeElement).toBe(button('open'));
  });

  it('leaves a focus that is already somewhere else', async () => {
    button('pick').click();
    button('beside').focus();
    await vi.waitFor(() => expect(hidden()).toBe(true));
    expect(document.activeElement).toBe(button('beside'));
  });
});
