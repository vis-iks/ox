/** What a code that changes is made from: the secret of the site, and how it wants its codes. */
export interface CodeKey {
  readonly secret: Uint8Array<ArrayBuffer>;
  readonly digits: number;
  /** Seconds that a code lasts. */
  readonly period: number;
  readonly hash: 'SHA-1' | 'SHA-256' | 'SHA-512';
}
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/** Reads the letters a site shows beside its QR code; five bits each. Nothing when it is not such a secret. */
export function bytesOf(secret: string): Uint8Array<ArrayBuffer> | null {
  const letters = secret.toUpperCase().replace(/[\s=-]/g, '');
  if (letters.length < 8 || [...letters].some((letter) => !LETTERS.includes(letter))) return null;
  const bits = [...letters].map((letter) => LETTERS.indexOf(letter).toString(2).padStart(5, '0')).join('');
  return new Uint8Array((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
}
/** The other way round, for a secret of our own. */
export function lettersOf(bytes: Uint8Array): string {
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  return (bits.match(/.{1,5}/g) ?? []).map((five) => LETTERS[parseInt(five.padEnd(5, '0'), 2)]).join('');
}

/** Reads what somebody pastes: the letters alone, or the whole `otpauth://` address that is in the QR code. */
export function readKey(text: string): CodeKey | null {
  const plain = text.trim();
  if (!/^otpauth:/i.test(plain)) {
    const secret = bytesOf(plain);
    return secret && { secret, digits: 6, period: 30, hash: 'SHA-1' };
  }
  const asked = new URLSearchParams(plain.slice(plain.indexOf('?') + 1));
  const secret = bytesOf(asked.get('secret') ?? '');
  const hash = ({ SHA256: 'SHA-256', SHA512: 'SHA-512' } as const)[(asked.get('algorithm') ?? '').toUpperCase()] ?? 'SHA-1';
  return secret && { secret, digits: Number(asked.get('digits')) || 6, period: Number(asked.get('period')) || 30, hash };
}

/** The code at a moment (RFC 6238). The browser does the cryptography; what is left is choosing four bytes of the answer. */
export async function codeAt({ secret, digits, period, hash }: CodeKey, time: number): Promise<string> {
  const step = new DataView(new ArrayBuffer(8));
  step.setBigUint64(0, BigInt(Math.floor(time / 1000 / period)));
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash }, false, ['sign']);
  const answer = new DataView(await crypto.subtle.sign('HMAC', key, step.buffer));
  const from = answer.getUint8(answer.byteLength - 1) & 15;
  return String((answer.getUint32(from) & 0x7fffffff) % 10 ** digits).padStart(digits, '0');
}
/** `123 456`: a code is easier to type over in two halves. */
export const halves = (code: string): string => (code ? `${code.slice(0, Math.ceil(code.length / 2))} ${code.slice(Math.ceil(code.length / 2))}` : '');
