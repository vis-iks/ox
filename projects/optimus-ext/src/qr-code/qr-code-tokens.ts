/**
 * Design tokens of `ox-qr-code`, in the shape of an Optimus component's (`components.oxqrcode`
 * of a preset; `withOptimusExt` from `optimus-ext/theme` adds them). They point at
 * semantic and primitive tokens only. The code is dark on light in every colour scheme: phone
 * cameras read light-on-dark codes badly. No group is called `light` or `dark`: Optimus reads those
 * names as colour schemes and leaves them out of the variables. The quiet zone is the `quietZone` input (in modules).
 */
export const qrCodeTokens = {
  root: { width: '10rem' },
  modules: { color: '{surface.950}' },
  background: { color: '{surface.0}' },
  border: { width: '1px', color: '{content.border.color}', radius: '{content.border.radius}' },
};
