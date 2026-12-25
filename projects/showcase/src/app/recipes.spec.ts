import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { FramePage } from './frame-page';
import { RECIPES } from './recipes';

const MAPS = ['map-app', 'explore', 'fleet', 'ride', 'trips'];
const files = Object.keys(import.meta.glob('../../../optimus-ext/templates/**/*.ts')).map((path) => path.split('/templates/')[1].replace(/\.ts$/, ''));

describe('the recipes', () => {
  it('has every file of templates/, and shows them all as code', () => {
    const shown = RECIPES.flatMap(({ source }) => (source && 'template' in source ? [source.template, ...(source.files ?? []).map((file) => `${source.template}/${file}`)] : []));
    expect(shown.sort()).toEqual(files.sort());
  });

  // The map needs WebGL and tiles from the internet.
  it.each(RECIPES.filter(({ id }) => !MAPS.includes(id)))('gives $id the height of its frame', async ({ id }) => {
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
