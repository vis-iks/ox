import { TestBed } from '@angular/core/testing';
import { DEMOS } from '../../../optimus-ext/demos';
import { appConfig } from './app.config';
import { componentsOf, OPTIMUS, PURPOSES } from './purposes';
import { BASICS } from './basics';
import { SCENES } from './scenes';

describe('the groups', () => {
  it('places every component of the kit under one purpose', () => {
    expect(PURPOSES.flatMap(componentsOf).sort()).toEqual(Object.keys(DEMOS).sort());
  });

  it('places every basic in one group', () => {
    expect(OPTIMUS.flatMap(componentsOf).sort()).toEqual(Object.keys(BASICS).sort());
  });

  it('keeps the code of each scene in a file with its name', () => {
    const files = Object.keys(import.meta.glob('./scenes/*.ts')).map((file) => file.replace(/^.*\/|\.ts$/g, ''));
    expect(files.sort()).toEqual(Object.keys(SCENES).sort());
    expect([...Object.keys(DEMOS), ...Object.keys(BASICS)]).toEqual(expect.arrayContaining(Object.keys(SCENES)));
  });

  it.each(Object.entries(SCENES))('renders the scene of %s', async (_, scene) => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const fixture = TestBed.createComponent((await scene.load())!);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).childElementCount).toBeGreaterThan(0);
  });
});
