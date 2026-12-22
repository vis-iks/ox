import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { FramePage } from './frame-page';
import { RECIPES } from './recipes';

describe('the recipes', () => {
  // The map needs WebGL and tiles from the internet.
  it.each(RECIPES.filter(({ id }) => id !== 'map-app'))('gives $id the height of its frame', async ({ id }) => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const fixture = TestBed.createComponent(FramePage);
    fixture.componentRef.setInput('name', `recipe-${id}`);
    fixture.autoDetectChanges();
    const page = await vi.waitFor(() => {
      const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.box > :not(router-outlet)');
      expect(element).not.toBeNull();
      return element!;
    }, 10_000);
    await vi.waitFor(() => expect(Math.max(page.offsetHeight, (page.firstElementChild as HTMLElement).offsetHeight)).toBeGreaterThanOrEqual(innerHeight));
  }, 15_000);
});
