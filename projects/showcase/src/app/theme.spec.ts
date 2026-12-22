import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { FIRST_LOOK, Theme } from './theme';

describe('the theme of the site', () => {
  const primary = () => getComputedStyle(document.documentElement).getPropertyValue('--p-primary-500').trim();

  beforeEach(() => localStorage.removeItem('ox-showcase-theme'));
  afterEach(() => localStorage.removeItem('ox-showcase-theme'));

  it('changes the preset and its colours, and remembers them', async () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const theme = TestBed.inject(Theme);
    expect(theme.look()).toEqual(FIRST_LOOK);
    await theme.set({ preset: 'Nora', primary: 'violet', surface: 'stone' });
    await vi.waitFor(() => expect(primary()).toBe('#8b5cf6'));
    TestBed.resetTestingModule().configureTestingModule({ providers: appConfig.providers });
    expect(TestBed.inject(Theme).look()).toEqual({ preset: 'Nora', primary: 'violet', surface: 'stone' });
  });

  it('starts from what still exists of a saved theme', () => {
    localStorage.setItem('ox-showcase-theme', '{"preset":"Gone","primary":"blue"}');
    TestBed.configureTestingModule({ providers: appConfig.providers });
    expect(TestBed.inject(Theme).look()).toEqual({ ...FIRST_LOOK, primary: 'blue' });
  });
});
