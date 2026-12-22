import { type CoordinateParse, parseCoordinates } from './coordinates';
import { formatDms, formatLngLat } from './geo';

const position = (text: string, order?: 'lat-lon' | 'lon-lat'): readonly number[] | string => {
  const result = parseCoordinates(text, order);
  return result.ok ? result.position : result.reason;
};

describe('parseCoordinates', () => {
  it('reads decimal degrees in the usual separators, latitude first', () => {
    for (const text of ['52.3731, 4.8922', '52.3731 4.8922', '52.3731;4.8922', '52.3731 / 4.8922', ' 52.3731 ,4.8922 ', 'lat 52.3731 lon 4.8922']) {
      expect(position(text), text).toEqual([4.8922, 52.3731]);
    }
  });

  it('reads decimal commas', () => {
    expect(position('52,3731 4,8922')).toEqual([4.8922, 52.3731]);
    expect(position('52,3731; 4,8922')).toEqual([4.8922, 52.3731]);
    expect(position('52,3731, 4,8922')).toEqual([4.8922, 52.3731]);
  });

  it('reads signs and the letters of the hemisphere', () => {
    expect(position('-33.8568, 151.2153')).toEqual([151.2153, -33.8568]);
    expect(position('33.8568 S 151.2153 E')).toEqual([151.2153, -33.8568]);
    expect(position('S 33.8568 E 151.2153')).toEqual([151.2153, -33.8568]);
    expect(position('40.7 N, 74.0 W')).toEqual([-74, 40.7]);
  });

  it('lets the letters decide the order', () => {
    expect(position('4.8922 E 52.3731 N')).toEqual([4.8922, 52.3731]);
    expect(position('E 4.8922, N 52.3731')).toEqual([4.8922, 52.3731]);
  });

  it('reads degrees, minutes and seconds', () => {
    const at = parseCoordinates("52°22'23.2\" N 4°53'32.0\" E");
    expect(at).toMatchObject({ ok: true, format: 'dms', assumed: false });
    const [lng, lat] = (at as Extract<CoordinateParse, { ok: true }>).position;
    expect(lat).toBeCloseTo(52.37311, 4);
    expect(lng).toBeCloseTo(4.89222, 4);
    expect(position('52° 22′ 23″ N, 4° 53′ 32″ E')).toEqual(position("52 22 23 N 4 53 32 E"));
    const short = position('52°22′ 4°53′') as number[];
    expect(short[0]).toBeCloseTo(4.88333, 4);
    expect(short[1]).toBeCloseTo(52.36667, 4);
  });

  it('reads what the formatters write', () => {
    const point = [4.89221, 52.37311] as const;
    for (const text of [formatLngLat(point), formatDms(point)]) {
      const result = parseCoordinates(text);
      expect(result.ok, text).toBe(true);
      const [lng, lat] = (result as Extract<CoordinateParse, { ok: true }>).position;
      expect(lat).toBeCloseTo(point[1], 3);
      expect(lng).toBeCloseTo(point[0], 3);
    }
  });

  it('knows longitude first when a number cannot be a latitude', () => {
    expect(parseCoordinates('151.2153, -33.8568')).toEqual({ ok: true, position: [151.2153, -33.8568], format: 'decimal', assumed: false });
  });

  it('says when it had to assume the order, and takes the other on request', () => {
    expect(parseCoordinates('52.3, 4.9')).toMatchObject({ ok: true, position: [4.9, 52.3], assumed: true });
    expect(parseCoordinates('52.3, 4.9', 'lon-lat')).toMatchObject({ ok: true, position: [52.3, 4.9], assumed: true });
  });

  it('says why it is not a position', () => {
    expect(position('')).toBe('empty');
    expect(position('   ')).toBe('empty');
    expect(position('Amsterdam')).toBe('format');
    expect(position('52.3')).toBe('format');
    expect(position('52.3 4.9 7')).toBe('format');
    expect(position('52.3 N 4.9 N')).toBe('axes');
    expect(position('52°75′ N 4° E')).toBe('minutes');
    expect(position('95, 100')).toBe('latitude');
    expect(position('95 N 4 E')).toBe('latitude');
    expect(position('52, 190')).toBe('longitude');
    expect(position('200, 190')).toBe('latitude');
    expect(position('-52 S 4 E')).toBe('format');
  });
});
