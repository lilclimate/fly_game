const paths = {
  play: "M7 4l13 8-13 8z",
  hangar: "M2 13l8-3 3-6q3-3 4-1l-2 7 7 5-1 2-8-2-3 5 1 2-3-1-3-2 3-1 1-5-7 2Z",
  load: "M3 5h7l3 3h8v12H3z M3 11h18",
  log: "M5 3h15v18H5z M8 3v18 M11 8h6 M11 12h4 M3 7h3 M3 16h3",
  gallery: "M3 5h18v14H3z M3 17l6-6 5 5 3-3 4 4 M16 8a1 1 0 1 0 .1 0",
  guide: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  settings:
    "M9 5l1-3h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1z M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0",
  audio: "M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 4q7 8 0 16",
  mute: "M3 9h4l5-5v16l-5-5H3z M16 9l6 6 M16 15l6-6",
  full: "M3 9V3h6 M15 3h6v6 M21 15v6h-6 M3 15v6h6",
  back: "M20 12H4l7-7 M4 12l7 7",
  photo: "M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0",
  map: "M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3z M9 3v15 M15 6v15",
  save: "M4 3h13l4 4v14H4z M8 3v7h8V3 M8 21v-7h9v7",
};
export const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>';
export const wings =
  '<svg class="wings" viewBox="0 0 300 34"><path d="M0 16h89m122 0h89M142 12L94 5l6 6 40 5-33-2 6 5 28 1-21 2 7 4 17-3M158 12l48-7-6 6-40 5 33-2-6 5-28 1 21 2-7 4-17-3"/><circle cx="150" cy="17" r="10"/><path fill="currentColor" d="M150 2l3 15-3 15-3-15zM135 17l15-3 15 3-15 3zM78 16l3-3 3 3-3 3zM216 16l3-3 3 3-3 3z"/></svg>';
