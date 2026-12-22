import { describe, expect, it } from 'vitest';
import { fillText, readSchedulerTexts } from './scheduler-texts';

const KEYS = { more: 'oxSchedulerMore', label: 'oxSchedulerAgendaLabel' } as const;
const DEFAULTS = { more: '+{count} more', label: 'Agenda' };

describe('scheduler texts', () => {
  it('fills placeholders and leaves unknown ones', () => {
    expect(fillText('+{count} more {x}', { count: 3 })).toBe('+3 more {x}');
  });

  it('reads spoken texts from aria, the rest from the top level, English otherwise', () => {
    expect(readSchedulerTexts({}, KEYS, DEFAULTS, ['label'])).toEqual(DEFAULTS);
    expect(readSchedulerTexts({ oxSchedulerMore: '+{count} meer', aria: { oxSchedulerAgendaLabel: 'Agenda NL' }, oxSchedulerAgendaLabel: 'no' }, KEYS, DEFAULTS, ['label'])).toEqual({ more: '+{count} meer', label: 'Agenda NL' });
  });
});
