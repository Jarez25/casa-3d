// Casa: muros, vanos, puertas y luces de techo. Lo usan la vista 3D y los planos.
const PI = Math.PI;
const T = 0.16;
const XR = 5.6;
const XE = 10.4;
const ZF = 14;
const ZB = 14.9;
const win = (a, b, y0 = 0.9, y1 = 2.15) => ({ a, b, y0, y1, win: true });

// [dirección, posición, desde, hasta, vanos]
export const MUROS = [
  ['x', 0, -T / 2, XE + T / 2, [win(1.5, 3.1, 1.15), win(8.95, 9.95, 1.45, 2.2)]],
  ['z', 0, 0, ZF, [win(4.9, 6.9, 0.6), win(7.7, 8.9, 0.6)]],
  ['x', ZF, -T / 2, XR, [win(0.9, 3.3, 0.7), { a: 4.2, b: 5.2 }]],
  ['z', XE, 0, ZB, [win(8.7, 10.2)]],
  ['x', ZB, XR - T / 2, XE + T / 2, [win(7.0, 9.2, 0.8)]],
  ['z', XR, 0, ZB, [{ a: 5.9, b: 7.1, y1: 2.3 }, { a: 11.3, b: 12.2 }]],
  ['x', 2.1, XR, XE, [{ a: 7.2, b: 8.0 }]],
  ['x', 5.5, XR, XE, [{ a: 5.85, b: 6.7 }]],
  ['x', 7.5, XR, XE, [{ a: 5.85, b: 6.7 }]],
  ['x', 11.1, XR, XE],
  ['z', 6.95, 5.5, 7.5, [{ a: 6.1, b: 6.9 }]],
];

// [x, z, ancho, giro de la hoja abierta]
export const PUERTAS = [[5.9, 5.45, 0.8, PI / 2], [5.9, 7.55, 0.8, -PI / 2], [5.65, 11.35, 0.85, 0], [7.25, 2.15, 0.75, -PI / 2], [7.0, 6.86, 0.75, 0]];

export const SPOTS = [
  [1.5, 1.8], [4.2, 1.8], [1.5, 4.6], [4.2, 4.6], [1.5, 8.2], [4.2, 8.2], [1.5, 11.6], [4.2, 11.6],
  [8, 3.8], [6.9, 3], [8, 9.3], [6.9, 10.2], [8, 13], [6.9, 14], [6.5, 1], [8.8, 1], [8.6, 6.5], [6.28, 6.5],
];
