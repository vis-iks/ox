import { type MapPlace, fillText, highlightParts, placesInBox, readMapTexts, sortPlaces, withDistance } from './place';

const PLACE = (id: string, title: string, position: [number, number], distance?: number): MapPlace => ({ id, title, position, distance });

describe('place helpers', () => {
  it('fills placeholders and leaves unknown ones', () => {
    expect(fillText('{n} of {total} {x}', { n: 2, total: 5 })).toBe('2 of 5 {x}');
  });

  it('reads texts: spoken from aria, visible from the top, English otherwise', () => {
    const keys = { a: 'oxA', b: 'oxB' };
    const texts = readMapTexts({ oxA: 'Hello', aria: { oxB: 'Spoken' } }, keys, { a: 'A', b: 'B' }, ['b']);
    expect(texts).toEqual({ a: 'Hello', b: 'Spoken' });
    expect(readMapTexts({}, keys, { a: 'A', b: 'B' }, ['b'])).toEqual({ a: 'A', b: 'B' });
  });

  it('keeps the places in a box, also across the date line', () => {
    const places = [PLACE('a', 'A', [5, 52]), PLACE('b', 'B', [8, 52]), PLACE('c', 'C', [-179, 0]), PLACE('d', 'D', [179, 0])];
    expect(placesInBox(places, [[4, 51], [6, 53]]).map((p) => p.id)).toEqual(['a']);
    expect(placesInBox(places, [[170, -1], [-170, 1]]).map((p) => p.id)).toEqual(['c', 'd']);
    expect(placesInBox(places, null)).toHaveLength(4);
  });

  it('adds distances without touching a given one, and sorts', () => {
    const places = withDistance([PLACE('a', 'Beta', [5.01, 52]), PLACE('b', 'alpha', [5.02, 52], 1)], [5, 52]);
    expect(places[0].distance).toBeGreaterThan(600);
    expect(places[1].distance).toBe(1);
    expect(sortPlaces(places, 'distance').map((p) => p.id)).toEqual(['b', 'a']);
    expect(sortPlaces(places, 'name').map((p) => p.id)).toEqual(['b', 'a']);
    expect(sortPlaces([PLACE('x', 'X', [0, 0]), PLACE('y', 'Y', [0, 0], 5)], 'distance').map((p) => p.id)).toEqual(['y', 'x']);
  });

  it('marks every word of a query, ignoring case and accents', () => {
    expect(highlightParts('Café de Paris', 'cafe par')).toEqual([
      { text: 'Café', match: true },
      { text: ' de ', match: false },
      { text: 'Par', match: true },
      { text: 'is', match: false },
    ]);
    expect(highlightParts('Plain', '')).toEqual([{ text: 'Plain', match: false }]);
  });
});
