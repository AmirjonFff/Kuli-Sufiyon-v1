const shapes = {
  instagram:
    '<rect x="3" y="3" width="18" height="18" rx="5.2" stroke-width="1.9"/><circle cx="12" cy="12" r="4.3" stroke-width="1.9"/><circle cx="17.55" cy="6.55" r="1.15" stroke="none" fill="currentColor"/>',
  tiktok:
    '<path fill="currentColor" stroke="none" d="M13.3 2h3.5a5.4 5.4 0 0 0 5.1 5.3v3.5a9.1 9.1 0 0 1-5.1-1.6v6.6a6.4 6.4 0 1 1-5.5-6.33v3.64a2.9 2.9 0 1 0 2 2.72Z"/>',
  external: '<path d="M5.5 18.5 18.5 5.5M6.5 5.5h12v12"/>',
  compare: '<path d="M4 20V10h4v10zM10 20V4h4v16zM16 20V7h4v13z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  call: '<path d="M5.4 3h3l2.1 5.2-2.6 2.4a15 15 0 0 0 5.6 5.5l2.4-2.5 5.1 2.1v3.1a2.2 2.2 0 0 1-2.4 2.2C10 20.1 3.8 14 3 5.5A2.3 2.3 0 0 1 5.4 3Z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  plan: '<path d="M9 21H3V3h18v18h-7M3 13h7m0-10v6m0 4v2m5-4h6m-5 0v4"/>',
  message:
    '<path d="M4.5 17.8a9 9 0 0 1-2-5.8c0-5.1 4.3-9.1 9.6-9.1s9.5 4 9.5 9.1-4.2 9.1-9.5 9.1c-1.5 0-2.8-.3-4.1-.8l-5 1.2z"/><path d="M8.1 12h.1m3.8 0h.1m3.8 0h.1" stroke-width="2.4"/>',
  prev: '<path d="m14.7 5.5-6.5 6.5 6.5 6.5"/>',
  next: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  minus: '<path d="M4 12h16"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  spin: '<path d="M7 6.8C4 7.7 2 9.5 2 12c0 3.5 4.4 6 10 6s10-2.5 10-6-4.4-6-10-6V3L8.5 6.5l3.5 3.6V6"/>',
  drag: '<path d="M7 12V5a1.7 1.7 0 0 1 3.4 0v5-7a1.7 1.7 0 0 1 3.4 0v7-5a1.7 1.7 0 0 1 3.4 0v6-3a1.7 1.7 0 0 1 3.4 0v6a8 8 0 0 1-8 8c-3 0-5-2-6-3l-4-6a1.8 1.8 0 0 1 2.8-2L7 13"/>',
  reset: '<path d="M3 5v5h5M3 10a9 9 0 1 1 .5 6"/>',
  file: '<path d="M5 2h9l5 5v15H5zM13 2v6h6M8.5 13h7m-7 4h5"/>',
  send: '<path d="m3 3 19 9-19 9 3-9zM6 12h8"/>',
}
export const icon = (name) =>
  '<svg aria-hidden="true" height="24" width="24" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
  shapes[name] +
  '</svg>'
