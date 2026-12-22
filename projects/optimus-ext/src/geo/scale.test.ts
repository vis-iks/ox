import { metresPerPixel, scaleBar, scaleBarImperial } from './scale';

describe('scale bars', () => {
  it('picks a round metric length that fits', () => {
    expect(scaleBar(10, 96)).toEqual({ metres: 500, px: 50 });
    expect(scaleBar(0, 96)).toEqual({ metres: 0, px: 0 });
  });

  it('picks a round length in feet, and miles from a mile up', () => {
    // 1 m/px, 96 px: 96 m = 315 ft, so 200 ft.
    expect(scaleBarImperial(1, 96)).toMatchObject({ value: 200, unit: 'ft' });
    // 100 m/px: 9.6 km = 5.97 mi, so 5 mi.
    expect(scaleBarImperial(100, 96)).toMatchObject({ value: 5, unit: 'mi' });
    expect(scaleBarImperial(Number.NaN, 96)).toEqual({ value: 0, unit: 'ft', px: 0 });
  });

  it('never draws a bar longer than the room', () => {
    for (const zoom of [2, 6, 10, 14, 18]) {
      const perPx = metresPerPixel(zoom, 52);
      expect(scaleBarImperial(perPx, 96).px).toBeLessThanOrEqual(96);
      expect(scaleBar(perPx, 96).px).toBeLessThanOrEqual(96);
    }
  });
});
