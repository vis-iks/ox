/**
 * Prints one part of the page, whatever is around it: a copy of it in a hidden frame, with the styles of this page.
 * Styles that hide everything else would have to reach into the app around this one.
 */
export function printPart(part: HTMLElement, title: string): void {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position: fixed; width: 0; height: 0; border: 0';
  frame.setAttribute('aria-hidden', 'true');
  // Without a doctype the browser gives tables another text size.
  frame.srcdoc = '<!doctype html><body style="margin: 0"></body>';
  frame.onload = () => {
    const [page, own] = [frame.contentDocument!, frame.contentWindow!];
    for (const style of document.querySelectorAll('style, link[rel="stylesheet"]')) page.head.append(page.importNode(style, true));
    for (const sheet of document.adoptedStyleSheets) page.head.append(Object.assign(page.createElement('style'), { textContent: [...sheet.cssRules].map(({ cssText }) => cssText).join('\n') }));
    page.title = title;
    // The app may set its font on an element that is not copied.
    page.body.style.fontFamily = getComputedStyle(part).fontFamily;
    page.body.append(page.importNode(part, true));
    own.addEventListener('afterprint', () => frame.remove());
    // Style sheets with an address of their own have to come in first.
    setTimeout(() => { own.focus(); own.print(); }, 300);
  };
  document.body.append(frame);
}
