import { areaParts, formatArea, formatDistance, geodesicDistance, ringArea } from './measure';
import { scaleBar } from './scale';
import { coverInsetOf } from './camera-fit';

describe('geo measuring', () => {
  it('measures a distance on the spheroid and an area on the sphere', () => {
    expect(geodesicDistance([4.8952, 52.3702], [4.4777, 51.9244])).toBeCloseTo(57_400, -3);
    const square = ringArea([[0, 0], [0.01, 0], [0.01, 0.01], [0, 0.01]]);
    expect(square).toBeGreaterThan(1.2e6);
    expect(square).toBeLessThan(1.25e6);
  });

  it('writes them short, in the language', () => {
    expect([640, 1234, 57_400].map((m) => formatDistance(m, 'en'))).toEqual(['640 m', '1.2 km', '57 km']);
    expect(formatDistance(1234, 'nl')).toBe('1,2 km');
    expect(formatArea(23_500, 'en')).toBe('2.35 ha');
    expect(areaParts(5_000_000)).toEqual({ value: 5, unit: 'km2' });
  });

  it('picks a round scale and keeps clear of what covers the map', () => {
    expect(scaleBar(10, 96)).toEqual({ metres: 500, px: 50 });
    const map = { top: 0, left: 0, right: 1000, bottom: 800 };
    const inset = coverInsetOf(map, [{ edge: 'bottom', box: { top: 600, bottom: 800, left: 0, right: 1000 } }], 10);
    expect(inset).toEqual({ top: 10, right: 10, bottom: 210, left: 10 });
  });
});
