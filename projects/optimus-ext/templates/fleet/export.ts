import { type Trip, dateOf } from './history';

/** Rows as CSV, with quotes where a value needs them. */
export function csvOf(head: readonly string[], rows: readonly (readonly (string | number)[])[]): string {
  const cell = (value: string | number): string => (/[",\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value));
  return [head, ...rows].map((row) => row.map(cell).join(',')).join('\n');
}

/** Trips as a GPX track with times, for another map or a bike computer. */
export function gpxOf(name: string, day: string, trips: readonly Trip[]): string {
  const time = (minutes: number): string => {
    const at = dateOf(day);
    at.setHours(0, 0, Math.round(minutes * 60), 0);
    return at.toISOString();
  };
  const plain = (text: string): string => text.replace(/[<>&"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
  const tracks = trips.map((trip) => `<trk><name>${plain(`${trip.from} to ${trip.to}`)}</name><trkseg>${trip.path.map(([lng, lat], index) => `<trkpt lat="${lat}" lon="${lng}"><time>${time(trip.start + ((trip.end - trip.start) * index) / Math.max(1, trip.path.length - 1))}</time></trkpt>`).join('')}</trkseg></trk>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="fleet" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${plain(name)}</name></metadata>${tracks.join('')}</gpx>`;
}

/** Gives the browser a file to save. */
export function download(name: string, type: string, text: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href));
}
