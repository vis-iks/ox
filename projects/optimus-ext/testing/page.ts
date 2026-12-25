import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import { provideTestMap } from './map';

/** Opens an example app in a test, without the tiles from the internet; `press` clicks the button or link with that name. */
export async function openPage<T>(type: Type<T>) {
  TestBed.configureTestingModule({ providers: [provideOptimus({}), provideTestMap()] });
  const fixture = TestBed.createComponent(type);
  const page = fixture.componentInstance as T & { basemap?: unknown };
  if (page.basemap) page.basemap = null;
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const press = async (text: string) => {
    const button = [...host.querySelectorAll<HTMLElement>('button, a')].find((own) => (own.getAttribute('aria-label') ?? own.textContent ?? '').trim() === text);
    expect(button, text).toBeDefined();
    button!.click();
    await fixture.whenStable();
  };
  return { fixture, page: page as T, host, press };
}

/** Drops files on the first element that fits, dialogs included, as from a folder on the desktop. */
export function dropFiles(selector: string, ...files: readonly File[]): void {
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
  const place = document.querySelector(selector);
  expect(place, selector).not.toBeNull();
  place!.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
}
