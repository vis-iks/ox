import { fillText, readMapTexts } from './place';

const KEYS = { label: 'oxThingLabel', hello: 'oxThingHello' } as const;
const DEFAULTS = { label: 'Thing', hello: 'Hello {name}' };

describe('texts', () => {
  it('fills the names it has a value for', () => {
    expect(fillText('Hello {name}, {n} of {total}', { name: 'Ada', n: 2 })).toBe('Hello Ada, 2 of {total}');
  });

  it('reads spoken texts from aria and the rest from the top, English for what is missing', () => {
    expect(readMapTexts({}, KEYS, DEFAULTS, ['label'])).toEqual(DEFAULTS);
    expect(readMapTexts({ oxThingHello: 'Hallo {name}', oxThingLabel: 'top', aria: { oxThingLabel: 'Ding' } }, KEYS, DEFAULTS, ['label'])).toEqual({ label: 'Ding', hello: 'Hallo {name}' });
    expect(readMapTexts(undefined, KEYS, DEFAULTS)).toEqual(DEFAULTS);
  });
});
