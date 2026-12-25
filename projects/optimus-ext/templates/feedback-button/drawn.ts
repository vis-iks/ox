/** Pictures of the page, drawn: they stand in for what visitors sent. */
const asAddress = (svg: string): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const text = (x: number, y: number, words: string, size = 16, fill = '#334155', weight = 400): string => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}">${words}</text>`;
const box = (x: number, y: number, width: number, height: number, fill: string, round = 6, line = 'none'): string => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${round}" fill="${fill}" stroke="${line}"/>`;
const page = (width: number, height: number, inside: string): string => asAddress(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui, sans-serif">${box(0, 0, width, height, '#ffffff', 0)}${inside}</svg>`);
const TINTS = { Back: ['#dcfce7', '#15803d'], Late: ['#fee2e2', '#b91c1c'], Out: ['#e0f2fe', '#0369a1'], Due: ['#f1f5f9', '#475569'] } as const;

/** The page Bookings. With `clash`, a long name runs into the next column. */
export function bookingsPicture(clash: boolean): string {
  const rows: readonly (readonly [string, string, string, keyof typeof TINTS])[] = [['Fuut', '09:30 – 12:30', 'Family Roos', 'Back'], ['Aalscholver', '10:00 – 13:00', 'Hidde Postma', 'Late'], ['Waterhoen', '10:30 – 16:30', 'Anna Kowalska', 'Out'], ['De Goede Verwachting', '11:00 – 17:00', 'Studio Lindhout', 'Out'], ['IJsvogel', '13:00 – 15:00', 'Mats Eriksen', 'Out']];
  return page(1200, 750, [
    box(0, 0, 200, 750, '#f8fafc', 0), box(16, 74, 168, 40, '#e0f2fe'), text(28, 42, 'Quayside', 20, '#0f172a', 700), text(28, 100, 'Bookings', 16, '#0369a1', 600), text(28, 148, 'Boats'), text(28, 192, 'Customers'),
    text(240, 96, 'Bookings', 26, '#0f172a', 700), box(944, 68, 104, 40, '#ffffff', 6, '#cbd5e1'), text(970, 94, 'Export'), box(1060, 68, 112, 40, '#0ea5e9'), text(1073, 93, 'New booking', 13, '#ffffff', 600),
    ...[['Out now', '4'], ['Back today', '1'], ['Today', '€ 1,020']].map(([name, value], at) => box(240 + at * 316, 140, 300, 96, '#ffffff', 8, '#e2e8f0') + text(260 + at * 316, 174, name, 14, '#64748b') + text(260 + at * 316, 212, value, 26, '#0f172a', 700)),
    ...rows.map(([boat, time, who, state], at) => {
      const y = 270 + at * 66;
      const long = clash && boat.length > 15;
      return `<path d="M240 ${y + 66}H1172" stroke="#e2e8f0"/>${text(256, y + 40, boat, long ? 24 : 16, '#0f172a', 600)}${text(long ? 440 : 480, y + 40, time)}${text(700, y + 40, who)}${box(1040, y + 18, 60, 30, TINTS[state][0])}${text(1052, y + 39, state, 14, TINTS[state][1], 600)}`;
    }),
  ].join(''));
}
/** Changing a booking on a phone, with the keyboard over the button. */
export const phonePicture = (): string =>
  page(390, 780, [
    text(20, 48, 'Change boat', 22, '#0f172a', 700),
    ...[['Boat', 'Waterhoen'], ['From', '10:30'], ['To', '16:30'], ['People', '4']].map(([name, value], at) => text(20, 96 + at * 84, name, 14, '#475569', 600) + box(20, 106 + at * 84, 350, 44, '#ffffff', 6, at === 3 ? '#0ea5e9' : '#cbd5e1') + text(34, 134 + at * 84, value)),
    box(270, 470, 100, 42, '#0ea5e9'), text(300, 497, 'Save', 16, '#ffffff', 600), box(0, 492, 390, 288, '#d1d5db', 0),
    ...Array.from({ length: 30 }, (_, at) => box(8 + (at % 10) * 38, 508 + Math.floor(at / 10) * 56, 32, 44, '#ffffff', 5)), box(90, 684, 210, 44, '#ffffff', 5),
  ].join(''));
