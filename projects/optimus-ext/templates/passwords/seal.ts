/** A file that only opens with its password. The browser does the cryptography: PBKDF2 makes a key of the password, AES-GCM locks the text. */
export interface Sealed {
  readonly sealed: 'PBKDF2-SHA-256, AES-256-GCM';
  readonly rounds: number;
  readonly salt: string;
  readonly start: string;
  readonly data: string;
}
const toText = (bytes: Uint8Array): string => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
const toBytes = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text), (sign) => sign.charCodeAt(0));

async function keyOf(password: string, salt: Uint8Array<ArrayBuffer>, rounds: number): Promise<CryptoKey> {
  const own = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, own, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** The many rounds make each guess slow for a thief, and take you half a second. */
export async function seal(text: string, password: string, rounds = 600_000): Promise<Sealed> {
  const [salt, start] = [crypto.getRandomValues(new Uint8Array(16)), crypto.getRandomValues(new Uint8Array(12))];
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: start }, await keyOf(password, salt, rounds), new TextEncoder().encode(text));
  return { sealed: 'PBKDF2-SHA-256, AES-256-GCM', rounds, salt: toText(salt), start: toText(start), data: toText(new Uint8Array(data)) };
}
/** The text, or `null` when the password is wrong or somebody changed the file. */
export async function unseal(file: Sealed, password: string): Promise<string | null> {
  try {
    const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: toBytes(file.start) }, await keyOf(password, toBytes(file.salt), file.rounds), toBytes(file.data));
    return new TextDecoder().decode(text);
  } catch {
    return null;
  }
}
export const isSealed = (file: unknown): file is Sealed => typeof file === 'object' && !!file && typeof (file as Sealed).sealed === 'string' && typeof (file as Sealed).data === 'string';
