import type { KeptFile } from './model';

let made = 0;
/** Keeps a file in the page itself; yours goes to your own storage. */
export const keepFile = (file: File): KeptFile => ({ id: `kept-${++made}`, name: file.name, size: file.size, type: file.type, href: URL.createObjectURL(file) });
