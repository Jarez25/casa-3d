// San Juan: una vivienda del dúplex (la izquierda); la otra es su reflejo en x = 6.56.
// Muros, vanos, puertas y luces de techo. Lo usan la vista 3D y los planos.
const PI = Math.PI;
const T = 0.16;
const h = T / 2;
export const X = 6.56; // muro medianero
export const Z = 10; // fachada a la calle
const S = 3.16; // entre los cuartos y la zona social
const win = (a, b, y0 = 0.9, y1 = 2.15) => ({ a, b, y0, y1, win: true });
const corrediza = (a, b, abre) => ({ a, b, y1: 2.3, corrediza: true, abre });

// [dirección, posición, desde, hasta, vanos]; el último es el medianero, común a las dos
export const MUROS = [
  ['x', 0, -h, X, [corrediza(0.55, 2.65, 0), corrediza(3.45, 5.75, 0)]],
  ['x', Z, -h, X, [win(0.75, 2.45, 1, 2.15), win(3.65, 5.0, 1, 2.15), { a: 5.42, b: 6.4 }]],
  ['z', 0, 0, Z],
  ['z', S, 0, Z, [{ a: 3.12, b: 3.94 }, { a: 4.32, b: 5.06 }, { a: 6.2, b: 7.02 }]],
  ['x', 4.1, 0, S, [{ a: 1.22, b: 1.96 }]],
  ['x', 6, 0, S],
  ['z', X, 0, Z],
];

// [x, z, ancho, giro de la hoja abierta]
export const PUERTAS = [[3.1, 3.9, 0.72, PI], [1.27, 4.05, 0.64, PI / 2], [3.1, 4.36, 0.64, PI], [3.1, 6.98, 0.72, PI]];

export const SPOTS = [[1.1, 1.1], [1.1, 3.2], [2.5, 2.0], [0.65, 4.55], [2.3, 5.0], [1.1, 6.9], [2.2, 8.6], [4.5, 1.2], [5.5, 2.0], [4.5, 3.4], [5.3, 5.3], [4.2, 6.9], [5.4, 7.7], [4.4, 9.2], [2.3, 6.9],
];
