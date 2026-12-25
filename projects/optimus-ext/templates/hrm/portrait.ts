import type { Look } from './model';

const BEARD = 'M28 47c1 16 9 26 22 26s21-10 22-26c-4 7-8 10-12 10-3-3-17-3-20 0-4 0-8-3-12-10z';

/** The hair behind the head, and in front of it, on a square of 100. */
const HAIR: Readonly<Record<Look['cut'], { readonly back?: string; readonly front?: string }>> = {
  short: { front: 'M27 45c-3-22 10-32 24-32s26 10 22 32c-3-8-6-13-11-16-9 4-22 4-29 1-3 4-5 9-6 15z' },
  side: { front: 'M26 47c-4-22 8-35 26-35 16 0 25 12 22 34-3-9-7-14-13-17-8 1-20 0-26-5-3 6-7 12-9 23z' },
  curls: { back: 'M50 8c8 0 13 3 16 7 8 1 13 8 12 15 5 5 5 13 0 18 1 8-5 13-11 13H33c-6 0-12-5-11-13-5-5-5-13 0-18-1-7 4-14 12-15 3-4 8-7 16-7z', front: 'M28 42c0-12 8-22 22-22s22 10 22 22c-6-1-8-6-10-10-5 3-9 1-12-1-4 3-8 3-12 1-2 4-4 9-10 10z' },
  long: { back: 'M50 10c18 0 27 13 27 31 0 16 3 27 5 38H18c2-11 5-22 5-38 0-18 9-31 27-31z', front: 'M27 48c-2-20 7-32 23-32s25 12 23 32c-3-9-8-15-20-20-5 8-15 12-26 20z' },
  bob: { back: 'M50 10c19 0 28 13 28 31 0 11-1 19-4 25H26c-3-6-4-14-4-25 0-18 9-31 28-31z', front: 'M27 46c-2-20 8-30 23-30s25 10 23 30c-3-6-5-9-7-13-11 3-24 3-32 0-2 4-5 7-7 13z' },
  bun: { back: 'M50 2a11 11 0 1 1 0 22 11 11 0 0 1 0-22z', front: 'M27 45c-3-20 9-30 23-30s26 10 23 30c-3-9-9-16-23-17-14 1-20 8-23 17z' },
  bald: { front: 'M27 46c-2-5-2-9-1-13 2 3 3 7 3 11zM73 46c2-5 2-9 1-13-2 3-3 7-3 11z' },
  scarf: { back: 'M50 9c19 0 28 14 28 32 0 17 4 26 8 38H14c4-12 8-21 8-38C22 23 31 9 50 9z', front: 'M27 46c-1-19 8-29 23-29s24 10 23 29c1 8-2 17-7 22 9-6 13-16 13-26 0-20-11-32-29-32S21 22 21 42c0 10 4 20 13 26-5-5-8-14-7-22z' },
};

const hair = (path: string | undefined, color: string): string => (path ? `<path d="${path}" fill="${color}"/>` : '');

/** The address of a drawn face, for who has no photo here. */
export function portrait({ skin, hair: color, cut, top, beard, glasses }: Look): string {
  const { back, front } = HAIR[cut];
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${top}" opacity="0.18"/>${hair(back, color)}
    <path d="M14 104c0-19 14-29 36-29s36 10 36 29z" fill="${top}"/>
    <path d="M41 62h18v13c0 5-4 9-9 9s-9-4-9-9z" fill="${skin}"/><path d="M41 66c5 5 13 5 18 0v4c-5 4-13 4-18 0z" opacity="0.12"/>
    <ellipse cx="50" cy="45" rx="22" ry="25" fill="${skin}"/>${hair(beard ? BEARD : undefined, color)}${hair(front, color)}
    <g fill="#2b2430"><circle cx="41" cy="45" r="2.4"/><circle cx="59" cy="45" r="2.4"/></g>
    <path d="M43 57c4 4 10 4 14 0" fill="none" stroke="${beard ? skin : '#2b2430'}" opacity="${beard ? 1 : 0.65}" stroke-width="2.2" stroke-linecap="round"/>
    ${glasses ? '<g fill="none" stroke="#2b2430" stroke-width="2"><circle cx="41" cy="45" r="7.5"/><circle cx="59" cy="45" r="7.5"/><path d="M48.5 44c1-1 2-1 3 0"/></g>' : ''}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(drawing)}`;
}

/** The address of somebody's picture: a photo, or their drawn face. */
export const pictureOf = (picture: string | Look | null): string | null => (picture && typeof picture === 'object' ? portrait(picture) : picture);
