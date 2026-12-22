import { DEMOS } from '../../../optimus-ext/demos';
import { LEVELS, namesOf } from './taxonomy';

describe('the taxonomy', () => {
  it('places every component of the kit exactly once', () => {
    const placed = LEVELS.flatMap((level) => Object.values(level.groups).flatMap(namesOf));
    expect([...placed].sort()).toEqual(Object.keys(DEMOS).sort());
  });
});
