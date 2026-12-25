/** The widest a picture is kept: more is not to be seen on a page. */
const WIDEST = 1800;

/** A picture from your computer as an address, made smaller when it is huge; `null` when it is not a picture. Send the file to your server here instead. */
export async function dataUrl(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  const src = await new Promise<string | null>((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.onerror = () => done(null);
    reader.readAsDataURL(file);
  });
  const picture = await createImageBitmap(file).catch(() => null);
  // Drawings and moving pictures stay as they are.
  if (!src || !picture || picture.width <= WIDEST || /svg|gif/.test(file.type)) return src;
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDEST, height: Math.round((picture.height * WIDEST) / picture.width) });
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.85);
}
