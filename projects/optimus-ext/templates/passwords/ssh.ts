/** A pair of keys as SSH writes them. */
export interface KeyPair {
  readonly public: string;
  readonly private: string;
  readonly print: string;
}
const toText = (bytes: Iterable<number>): string => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
/** SSH puts the length in front of each part. */
const part = (bytes: Uint8Array): readonly number[] => [0, 0, bytes.length >> 8, bytes.length & 255, ...bytes];
const KIND = 'ssh-ed25519';

/** The short name of a public key, as a server shows it when you connect; `null` when it is not a key. */
export async function printOf(line: string): Promise<string | null> {
  const [kind, data] = line.trim().split(/\s+/);
  if (!/^(ssh-|ecdsa-)/.test(kind ?? '') || !data) return null;
  try {
    const bytes = Uint8Array.from(atob(data), (sign) => sign.charCodeAt(0));
    return `SHA256:${toText(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).replace(/=+$/, '')}`;
  } catch {
    return null;
  }
}
/** A new Ed25519 key from the browser; `null` in an older browser that cannot make one. */
export async function makeKeys(name: string): Promise<KeyPair | null> {
  try {
    const pair = (await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify'])) as CryptoKeyPair;
    const [open, secret] = await Promise.all([crypto.subtle.exportKey('raw', pair.publicKey), crypto.subtle.exportKey('pkcs8', pair.privateKey)]);
    const line = `${KIND} ${toText([...part(new TextEncoder().encode(KIND)), ...part(new Uint8Array(open))])} ${name}`;
    return { public: line, private: `-----BEGIN PRIVATE KEY-----\n${toText(new Uint8Array(secret))}\n-----END PRIVATE KEY-----`, print: (await printOf(line))! };
  } catch {
    return null;
  }
}
