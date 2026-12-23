import { readMapTexts } from 'optimus-ext/geo';

/** The ways to travel, public transport first. */
export const TRANSIT_MODES = ['train', 'metro', 'tram', 'bus', 'ferry', 'plane', 'walk', 'bike', 'run', 'car', 'other'] as const;
/** A way to travel: a vehicle as a traveller names it, or going there yourself. */
export type TransitMode = (typeof TRANSIT_MODES)[number];

/** A time on a board or in a journey. */
export interface TransitTime {
  /** The planned time as it is shown (`08:23`), in the stop's own time zone. */
  readonly planned: string;
  /** Minutes late, negative when early; `null` or left out without live times. */
  readonly delay?: number | null;
}

/** An icon as path data on a 24 × 24 box: filled (even-odd), and lines 2 wide. */
export interface TransitGlyph {
  readonly fill: string;
  readonly stroke?: string;
}

/** The icon of each way to travel; `ox-map-vehicles` draws the same ones on the map. */
export const TRANSIT_GLYPHS: Readonly<Record<TransitMode, TransitGlyph>> = {
  // Seen from the front: a round nose, one window, two lights, the track under it.
  train: {
    fill: 'M9 2h6a5 5 0 0 1 5 5v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V7a5 5 0 0 1 5-5ZM7.5 6.5A1.5 1.5 0 0 0 6 8v2.5A1.5 1.5 0 0 0 7.5 12h9a1.5 1.5 0 0 0 1.5-1.5V8a1.5 1.5 0 0 0-1.5-1.5ZM8 14a1.25 1.25 0 1 0 0 2.5A1.25 1.25 0 0 0 8 14ZM16 14a1.25 1.25 0 1 0 0 2.5A1.25 1.25 0 0 0 16 14ZM7.4 19.8h2.6L8.6 22.5H5.6ZM14 19.8h2.6l1.8 2.7h-3Z',
  },
  // In its tunnel: the arch around a smaller front.
  metro: {
    fill: 'M12 1.5A10 10 0 0 1 22 11.5V22.5H19.6V11.5A7.6 7.6 0 0 0 4.4 11.5V22.5H2V11.5A10 10 0 0 1 12 1.5ZM10 6.5h4a3.5 3.5 0 0 1 3.5 3.5v6.5a2.5 2.5 0 0 1-1.6 2.3l1.6 3.7h-2.4l-1.3-3.5h-3.6L8.9 22.5H6.5l1.6-3.7a2.5 2.5 0 0 1-1.6-2.3V10A3.5 3.5 0 0 1 10 6.5ZM9.5 9a1 1 0 0 0-1 1v2.5a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1Z',
  },
  // Narrow, with its pantograph on the wire.
  tram: {
    fill: 'M7 1h10v1.9h-3.7L12.2 5.2H15a3.5 3.5 0 0 1 3.5 3.5V16a3.5 3.5 0 0 1-3.5 3.5H9A3.5 3.5 0 0 1 5.5 16V8.7A3.5 3.5 0 0 1 9 5.2h1l1.1-2.3H7ZM9 7.5a1.3 1.3 0 0 0-1.3 1.3v3a1.3 1.3 0 0 0 1.3 1.3h6a1.3 1.3 0 0 0 1.3-1.3v-3A1.3 1.3 0 0 0 15 7.5ZM12 14.8a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6ZM5 21h14v2H5Z',
  },
  // Wide and square, on two wheels, a mirror at each side.
  bus: {
    fill: 'M6.5 2.5h11A3.5 3.5 0 0 1 21 6v11a2 2 0 0 1-1 1.7V20.5a1.5 1.5 0 0 1-3 0V19H7v1.5a1.5 1.5 0 0 1-3 0V18.7A2 2 0 0 1 3 17V6A3.5 3.5 0 0 1 6.5 2.5ZM6 6.5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1ZM6.8 14.3a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5ZM17.2 14.3a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5ZM.7 8h1.3v4H.7ZM22 8h1.3v4H22Z',
  },
  // A bow with its bridge, over the water.
  ferry: {
    fill: 'M10 1.5h4V4h3.5A1.5 1.5 0 0 1 19 5.5v4.2l2.3.8a1 1 0 0 1 .6 1.3L19.7 18a5 5 0 0 1-3.7-1.7 5.3 5.3 0 0 1-8 0A5 5 0 0 1 4.3 18L2.1 11.8a1 1 0 0 1 .6-1.3L5 9.7V5.5A1.5 1.5 0 0 1 6.5 4H10ZM7 6v3l5-1.7L17 9V6Z',
    stroke: 'M2 21c1.7 0 2.3-1 4-1s2.3 1 4 1 2.3-1 4-1 2.3 1 4 1 2.3-1 4-1',
  },
  plane: {
    fill: 'M12 1.5c1.1 0 1.8 1.4 1.8 3V9l7.9 4.9a.8.8 0 0 1 .4.7v1.7l-8.3-2.5v4.6l2.5 1.9v1.7L12 20.9l-4.3 1.1v-1.7l2.5-1.9v-4.6L1.9 16.3v-1.7a.8.8 0 0 1 .4-.7L10.2 9V4.5c0-1.6.7-3 1.8-3Z',
  },
  walk: {
    fill: 'M13 1.5a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z',
    stroke: 'M12 8 10.5 14.5 14 17.2 15.2 22M10.5 14.5 9.6 18 6.5 22M12 8 8 10 7 13.5M12 8 14.5 11.2 18 12.3',
  },
  bike: {
    fill: 'M14.5 2.5a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8Z',
    stroke: 'M5.5 13.5a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4ZM18.5 13.5a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4ZM12 19.5V15L8.8 12 12.5 8 15 11H18.5',
  },
  run: {
    fill: 'M15 1.5a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z',
    stroke: 'M13 8 10.5 13.5 14.5 16.2 13.5 22M10.5 13.5 8.5 17.5H3.5M13 8 8.5 8.2 6.5 11.5M13 8 15.5 11.2H19.5',
  },
  car: {
    fill: 'M7.7 4h8.6a2.5 2.5 0 0 1 2.4 1.7L20 9.7a3 3 0 0 1 2 2.8V18a1 1 0 0 1-1 1h-.5v.5a1.5 1.5 0 0 1-3 0V19h-11v.5a1.5 1.5 0 0 1-3 0V19H3a1 1 0 0 1-1-1v-5.5a3 3 0 0 1 2-2.8l1.3-4A2.5 2.5 0 0 1 7.7 4ZM7.8 6.3a.7.7 0 0 0-.6.5L6.3 9.5h11.4l-.9-2.7a.7.7 0 0 0-.6-.5ZM6.5 12.5a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8ZM17.5 12.5a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z',
  },
  // From one place to another.
  other: {
    fill: 'M5.5 15a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM18.5 2a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z',
    stroke: 'M11.5 18.5H15a3.25 3.25 0 0 0 0-6.5H9a3.25 3.25 0 0 1 0-6.5h3.5',
  },
};

/** Whether a feed's word is one of `TRANSIT_MODES`. */
export function isTransitMode(value: string): value is TransitMode {
  return (TRANSIT_MODES as readonly string[]).includes(value);
}

/** `+3` for three minutes late, `−1` for a minute early, empty when on time or unknown. */
export function delayText(delay: number | null | undefined): string {
  if (!delay) return '';
  return delay > 0 ? `+${delay}` : `−${Math.abs(delay)}`;
}

/** Whether a vehicle leaves from another track or platform than planned. */
export function trackChanged(track: string | null | undefined, planned: string | null | undefined): boolean {
  return !!track && !!planned && track !== planned;
}

/** Black or white, whichever reads best on a line's own colour (`#009fe3`, as a timetable feed gives it, with or without the `#`); white for a colour that is not in hex. */
export function transitInk(color: string): '#000000' | '#ffffff' {
  const hex = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color.trim());
  if (!hex) return '#ffffff';
  const [r, g, b] = hex.slice(1).map((part) => {
    const value = parseInt(part, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (light + 0.05) / 0.05 > 1.05 / (light + 0.05) ? '#000000' : '#ffffff';
}

/** A colour of a timetable feed as CSS: `009FE3` gets its `#`, anything else stays as it is. */
export function transitColor(color: string): string {
  return /^[0-9a-f]{6}$/i.test(color.trim()) ? `#${color.trim()}` : color;
}

/**
 * The words the transit components share, as keys of Optimus's `translation`. `late`, `early`, `cancelled`,
 * `platformWas` and `to` are read aloud only, so those are under `translation.aria`.
 */
export const TRANSIT_TRANSLATION_KEYS = {
  train: 'oxTransitTrain',
  metro: 'oxTransitMetro',
  tram: 'oxTransitTram',
  bus: 'oxTransitBus',
  ferry: 'oxTransitFerry',
  plane: 'oxTransitPlane',
  walk: 'oxTransitWalk',
  bike: 'oxTransitBike',
  run: 'oxTransitRun',
  car: 'oxTransitCar',
  other: 'oxTransitOther',
  platform: 'oxTransitPlatform',
  minutes: 'oxTransitMinutes',
  hours: 'oxTransitHours',
  late: 'oxTransitLate',
  early: 'oxTransitEarly',
  cancelled: 'oxTransitCancelled',
  platformWas: 'oxTransitPlatformWas',
  to: 'oxTransitTo',
} as const;

/** The shared words in one language. */
export type TransitTexts = Readonly<Record<keyof typeof TRANSIT_TRANSLATION_KEYS, string>>;

const DEFAULT_TEXTS: TransitTexts = {
  train: 'Train',
  metro: 'Metro',
  tram: 'Tram',
  bus: 'Bus',
  ferry: 'Ferry',
  plane: 'Plane',
  walk: 'Walk',
  bike: 'Bike',
  run: 'Run',
  car: 'Car',
  other: 'Other',
  platform: 'Platform',
  minutes: '{minutes} min',
  hours: '{hours} h {minutes} min',
  late: '{minutes} minutes late',
  early: '{minutes} minutes early',
  cancelled: 'cancelled',
  platformWas: 'was {platform}',
  to: 'to',
};

/** The shared words from Optimus's translation, English where one is missing. */
export function readTransitTexts(translation: unknown): TransitTexts {
  return readMapTexts(translation, TRANSIT_TRANSLATION_KEYS, DEFAULT_TEXTS, ['late', 'early', 'cancelled', 'platformWas', 'to']);
}

/** How long a journey takes, in words: `52 min`, `1 h 7 min`. */
export function durationText(minutes: number, texts: Pick<TransitTexts, 'minutes' | 'hours'>): string {
  const whole = Math.max(0, Math.round(minutes));
  const text = whole < 60 ? texts.minutes : texts.hours;
  return text.replace('{hours}', String(Math.floor(whole / 60))).replace('{minutes}', String(whole % 60));
}
