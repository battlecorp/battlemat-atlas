// Small stroke icons share a 24-unit grid.
const paths = {
  menu: 'M3 6h18M3 12h18M3 18h18',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  shapes: 'M12 3l5 8H7zM3 15h7v7H3zM21 18.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6',
  down: 'M6 9l6 6 6-6',
  book: 'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1zm0 0v14',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  paint: 'M10 13 19 3Q22 1 21 5l-8 11zM10 13c-6-2-4 6-8 7 5 2 11 0 11-4',
  ink: 'M3 21l4-12 9-3 2 2-3 9zM3 21l7-7m3-2a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M14 4l2-2 6 6-2 2z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  dusk: 'M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M3 8l2 2m16-2-2 2',
  moon: 'M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10z',
  grid: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2zm4 0v18m6-18v18M3 9h18M3 15h18',
  tune: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  dice: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3M7.5 7.5h.1m0 9h-.1m9-9h.1m0 9h-.1M12 12h.1',
  plus: 'M5 12h14M12 5v14', minus: 'M5 12h14', close: 'M6 6l12 12M6 18 18 6',
  fit: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M8 9h8v6H8z',
  expand: 'M4 10V4h6M4 4l6 6m4-6h6v6m0-6-6 6m6 4v6h-6m6 0-6-6m-4 6H4v-6m0 6 6-6',
  shrink: 'M10 4v6H4m6 0L4 4m10 0v6h6m-6 0 6-6m0 10h-6v6m0-6 6 6M4 14h6v6m0-6-6 6',
  check: 'M4 12l5 5L20 6', reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6',
  pin: 'M9 3h6l-1 6 4 4v2H6v-2l4-4zM12 15v6', copy: 'M9 9h11v11H9zM15 9V4H4v11h5', cut: 'M4 20 12 5l8 15M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 3l18 18',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5', more: 'M5 12h.1m6.9 0h.1m6.9 0h.1', save: 'M5 3h11l4 4v14H4V4q0-1 1-1zm3 0v5h7V3M8 21v-7h8v7',
  fold: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM15 4v16M8 9l3 3-3 3',
  eraser: 'M8 20 3 15 14 4l7 7-9 9zM20 20H8M9 9l7 7',
  door: 'M3 21h18M5 21V4h12v17M5 4l9-2v20l-9-1m6-9h.1',
  code: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  external: 'M6 18 18 6M6 6h12v12',
  run: 'M6 4v16l13-8z',
}

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(svg.namespaceURI, 'path')
  path.setAttribute('d', paths[name])
  svg.append(path)
  return svg
}
