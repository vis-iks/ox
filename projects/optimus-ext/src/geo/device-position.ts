import type { LngLat } from './geo';

/** Where the device is, as the browser reports it. */
export interface DeviceFix {
  readonly position: LngLat;
  /** The radius of the circle the device is somewhere in, metres; `null` when not reported. */
  readonly accuracy: number | null;
  /** Degrees clockwise from north the device travels in; `null` when standing still or not reported. */
  readonly heading: number | null;
  /** Metres per second, `null` when not reported. */
  readonly speed: number | null;
  /** Milliseconds since 1970. */
  readonly time: number;
}

/** Why the device's position is not available: the viewer said no, the device cannot tell, it took too long, or there is no such thing in this browser. */
export type DeviceProblem = 'denied' | 'unavailable' | 'timeout' | 'unsupported';

/** A browser reading as a `DeviceFix`. */
export function deviceFixOf(reading: Pick<GeolocationPosition, 'coords' | 'timestamp'>): DeviceFix {
  const { longitude, latitude, accuracy, heading, speed } = reading.coords;
  const finite = (value: number | null): number | null => (value !== null && Number.isFinite(value) ? value : null);
  return { position: [longitude, latitude], accuracy: finite(accuracy), heading: finite(heading), speed: finite(speed), time: reading.timestamp };
}

/** The problem a browser error is: code 1 is the viewer's refusal, 3 a timeout, anything else "cannot tell". */
export function deviceProblemOf(error: { readonly code?: number } | null | undefined): DeviceProblem {
  return error?.code === 1 ? 'denied' : error?.code === 3 ? 'timeout' : 'unavailable';
}

/** The browser can tell where the device is. */
export function canLocateDevice(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

/** Asks once. Prompts the viewer when the browser has not been told yet, so call it from a press, never on load. */
export function locateDevice(options: PositionOptions = { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 }): Promise<DeviceFix> {
  return new Promise((resolve, reject) => {
    if (!canLocateDevice()) return reject('unsupported' satisfies DeviceProblem);
    navigator.geolocation.getCurrentPosition(
      (reading) => resolve(deviceFixOf(reading)),
      (error) => reject(deviceProblemOf(error)),
      options,
    );
  });
}

/** Follows the device; returns the function that stops. Prompts like `locateDevice`: start it from a press. */
export function watchDevice(onFix: (fix: DeviceFix) => void, onProblem: (problem: DeviceProblem) => void, options: PositionOptions = { enableHighAccuracy: true, timeout: 20_000, maximumAge: 5_000 }): () => void {
  if (!canLocateDevice()) {
    onProblem('unsupported');
    return () => undefined;
  }
  const id = navigator.geolocation.watchPosition((reading) => onFix(deviceFixOf(reading)), (error) => onProblem(deviceProblemOf(error)), options);
  return () => navigator.geolocation.clearWatch(id);
}
