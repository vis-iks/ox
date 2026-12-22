import { describe, expect, it } from 'vitest';
import { placeCallout } from './map-callout-model';

const frame = { width: 800, height: 600 };
const size = { width: 240, height: 120 };

describe('placeCallout', () => {
  it('sits above its point, opening towards the middle with the tail on the point', () => {
    const left = placeCallout({ anchor: { x: 200, y: 400 }, size, frame });
    expect(left).toEqual({ side: 'above', x: 182, y: 264, tail: 18 });
    const right = placeCallout({ anchor: { x: 600, y: 400 }, size, frame });
    expect(right.x + right.tail).toBe(600);
    expect(right.x).toBe(600 + 18 - 240);
  });

  it('goes below when it would run off the top, and back when asked for below at the bottom', () => {
    expect(placeCallout({ anchor: { x: 200, y: 60 }, size, frame }).side).toBe('below');
    expect(placeCallout({ anchor: { x: 200, y: 560 }, size, frame, side: 'below' }).side).toBe('above');
  });

  it('flips a side that does not fit, then holds the card inside the map', () => {
    // Opening right would run off the right edge, so it opens left.
    const flipped = placeCallout({ anchor: { x: 300, y: 400 }, size, frame: { width: 420, height: 600 }, align: 'start' });
    expect(flipped.x).toBe(300 + 18 - 240);
    // Neither fits: clamped to the margin, the tail still at the point (but never past the corner inset).
    const narrow = placeCallout({ anchor: { x: 100, y: 400 }, size, frame: { width: 250, height: 600 } });
    expect(narrow.x).toBe(8);
    expect(narrow.tail).toBe(92);
    const edge = placeCallout({ anchor: { x: 2, y: 400 }, size, frame });
    expect(edge.tail).toBe(18);
  });

  it('centres when asked', () => {
    const centred = placeCallout({ anchor: { x: 400, y: 400 }, size, frame, align: 'center' });
    expect(centred.x).toBe(280);
    expect(centred.tail).toBe(120);
  });

  it('beside the point: vertically centred and clamped, flipped when it does not fit', () => {
    const right = placeCallout({ anchor: { x: 200, y: 300 }, size, frame, side: 'right' });
    expect(right).toEqual({ side: 'right', x: 216, y: 240, tail: 60 });
    const flipped = placeCallout({ anchor: { x: 700, y: 30 }, size, frame, side: 'right' });
    expect(flipped.side).toBe('left');
    expect(flipped.y).toBe(8);
    expect(flipped.tail).toBe(22);
  });
});
