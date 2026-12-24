import * as THREE from 'three';
import { BEDS, RECTS, ROOMS, buildApartment } from './apto.js';
import { MUEBLES, MUEBLES_APTO, MUEBLES_SANJUAN } from './catalogo.js';
import { buildHouse } from './house.js';
import { buildSanJuan } from './sanjuan.js';
import { sanitario } from './sanitario.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tapas = (id) => { const h = sanitario(id); return [...h.cajas, h.fria.M, h.fria.V].map((n) => [n.x, n.z]); };
const E = 1.6; // altura de los ojos

// Cada parada: posición de cámara, punto al que mira y los puntos intermedios
// (`via`) para llegar desde la anterior pasando por las puertas, nunca por un muro.
const CASA_STOPS = [
  { id: 'inicio', p: V(5.2, 19, 24), l: V(5.2, 0, 8) },
  { id: 'entrada', p: V(4.7, 1.65, 18.6), l: V(4.75, 1.45, 14), via: [[V(4.7, 6.5, 22.5), V(4.8, 1.4, 13)]] },
  { id: 'sala', p: V(4.75, E, 12.9), l: V(1.6, 0.95, 9.9), via: [[V(4.7, E, 14.1), V(4.2, 1.35, 9)]] },
  { id: 'comedor', p: V(4.75, E, 8.05), l: V(2.6, 0.85, 5.6), via: [[V(4.75, E, 10), V(3.1, 1.1, 6)]] },
  { id: 'cocina', p: V(4.7, E, 5.5), l: V(2.1, 1.1, 1.4), via: [[V(4.8, E, 6.6), V(3, 1.1, 2.4)]] },
  {
    id: 'habitacion-1', p: V(6.75, E, 4.95), l: V(9.4, 0.8, 3.5),
    via: [[V(4.85, E, 6.2), V(6, 1.4, 5.4)], [V(5.6, E, 6.45), V(8, 1.35, 6)], [V(6.28, E, 6.1), V(6.7, 1.3, 3.8)], [V(6.36, E, 5.4), V(7.6, 1.15, 3.6)]],
  },
  {
    id: 'bano-1', p: V(9.75, E, 1.7), l: V(6.9, 0.95, 0.55),
    via: [[V(7.45, E, 3.9), V(7.8, 1.2, 1.2)], [V(7.62, E, 2.1), V(8.3, 1.1, 0)], [V(8.3, E, 1.6), V(8.2, 1.1, 0)]],
  },
  {
    id: 'bano-2', p: V(7.1, E, 6.6), l: V(9.1, 0.85, 6.0),
    via: [[V(8.3, E, 1.6), V(7.3, 1.3, 2.6)], [V(7.62, E, 2.1), V(7.3, 1.3, 4)], [V(7.4, E, 3.9), V(6.5, 1.3, 5.5)], [V(6.28, E, 5.45), V(6.4, 1.3, 7.4)], [V(6.28, E, 6.45), V(8, 1.2, 6.6)]],
  },
  {
    id: 'habitacion-2', p: V(6.8, E, 10.55), l: V(8.9, 0.75, 8.5),
    via: [[V(6.4, E, 6.55), V(6.7, 1.3, 8)], [V(6.28, E, 7.5), V(7.3, 1.1, 9.4)], [V(6.62, E, 8.9), V(8.4, 0.95, 9.1)]],
  },
  {
    id: 'habitacion-3', p: V(6.65, E, 11.75), l: V(9.4, 0.75, 13.3),
    via: [[V(6.62, E, 8.9), V(6.35, 1.3, 7)], [V(6.28, E, 7.4), V(5.8, 1.35, 6.3)], [V(5.6, E, 6.6), V(4, 1.3, 7.2)], [V(4.85, E, 7.6), V(4.5, 1.3, 11)], [V(4.75, E, 10.8), V(6, 1.3, 12)], [V(5.6, E, 11.72), V(8, 1.1, 12.2)]],
  },
  { id: 'final', p: V(-6.5, 10.5, 21.5), l: V(5, 0, 7.6), via: [[V(6.6, 4.4, 13.2), V(7.4, 0, 10.5)], [V(3.5, 9.5, 19.5), V(5, 0, 9)]] },
];

const APTO_STOPS = [
  { id: 'inicio', p: V(10.1, 31, 26), l: V(10.1, 0, 5.4), alto: { p: V(35, 24, 5.2), l: V(9.4, 0, 5.2) } },
  { id: 'entrada', p: V(15.68, 1.65, 15.2), l: V(15.75, 1.4, 10.3), via: [[V(15.7, 8, 23), V(15.7, 1.3, 9)]] },
  { id: 'sala', p: V(16.95, E, 9.45), l: V(18.9, 0.8, 6.9), via: [[V(15.65, E, 10.4), V(15.6, 1.3, 8)], [V(15.9, E, 9.5), V(18, 1.1, 7.6)]] },
  { id: 'galeria', p: V(17.15, E, 5.7), l: V(19.3, 0.75, 4.6), via: [[V(17.1, E, 7.6), V(17.2, 1.2, 5)], [V(17.12, E, 6.2), V(17.9, 1.1, 4.6)]] },
  { id: 'terraza', p: V(17.65, E, 3.05), l: V(19, 0.5, 1.1), via: [[V(17.7, E, 4.7), V(18, 1, 2)], [V(17.85, E, 3.6), V(18.6, 0.8, 1.4)]] },
  {
    id: 'comedor', p: V(15.95, E, 9.35), l: V(14.2, 0.75, 7),
    via: [[V(17.85, E, 3.6), V(17.3, 1.2, 6)], [V(17.45, E, 4.7), V(17.1, 1.2, 7)], [V(17.12, E, 6.2), V(17, 1.2, 9)], [V(16.98, E, 8.2), V(16, 1.2, 9.2)], [V(16.6, E, 9.1), V(14.6, 1, 8)]],
  },
  { id: 'cocina', p: V(15.88, E, 6.8), l: V(15.6, 1.05, 4.6), via: [[V(16.05, E, 8.4), V(15.6, 1.1, 5)]] },
  {
    id: 'habitacion-3', p: V(12.02, E, 8.44), l: V(11.2, 0.45, 6.7),
    via: [[V(16.05, E, 8.4), V(14.5, 1.2, 9.7)], [V(15.2, E, 9.45), V(12, 1.3, 9.6)], [V(13, E, 9.6), V(11.4, 1.3, 9)], [V(12.1, E, 9.5), V(11.9, 1.2, 7)]],
  },
  {
    id: 'bano-2', p: V(8.4, E, 8.45), l: V(9, 0.75, 7.2),
    via: [[V(12.1, E, 8.95), V(12, 1.2, 10.5)], [V(11.5, E, 9.6), V(9, 1.3, 9.5)], [V(8.8, E, 9.55), V(8.3, 1.2, 8)], [V(8.33, E, 8.95), V(8.5, 1.1, 7.2)]],
  },
  {
    id: 'habitacion-2', p: V(6.3, E, 8.35), l: V(5.75, 0.55, 5.9),
    via: [[V(8.33, E, 8.95), V(8.2, 1.2, 10.5)], [V(7.8, E, 9.6), V(6, 1.3, 9.5)], [V(6.5, E, 9.5), V(6.2, 1.2, 7.8)]],
  },
  {
    id: 'habitacion-1', p: V(4.1, E, 9.3), l: V(1.2, 0.6, 7.8),
    via: [[V(6.28, E, 8.95), V(6.2, 1.2, 10.5)], [V(6, E, 9.55), V(4, 1.3, 9.5)], [V(4.9, E, 9.58), V(3, 1.1, 8.8)]],
  },
  { id: 'bano-1', p: V(3.15, E, 5.6), l: V(3.95, 0.65, 4.1), via: [[V(3.15, E, 7.6), V(3.1, 1.2, 5)], [V(3, E, 6.05), V(3.4, 1.1, 4.4)]] },
  {
    id: 'final', p: V(-7, 19, 24), l: V(10, 0, 5), alto: { p: V(30, 21, 17), l: V(10, 0, 5.2) },
    via: [[V(3.2, 4.4, 5.7), V(5, 0, 6)], [V(1.5, 11, 15), V(8, 0, 6)]],
  },
];

const SANJUAN_STOPS = [
  { id: 'inicio', p: V(6.56, 15.5, -19.5), l: V(6.56, 0, 1.2), alto: { p: V(6.56, 27, -20), l: V(6.56, 0, 2.6) } },
  { id: 'piscina', p: V(1.35, 1.65, -6.55), l: V(5.6, 1.25, -0.6), via: [[V(4.6, 7, -14.5), V(6.3, 1, 0)], [V(2.2, 3.7, -8.6), V(5.6, 1.2, 0)]] },
  { id: 'terraza', p: V(5.35, E, -3.25), l: V(1.6, 1.15, -0.6), via: [[V(1.5, E, -4.6), V(4.4, 1.3, 0)], [V(3.3, E, -3.4), V(4.2, 1.4, 0)]] },
  { id: 'cocina', p: V(3.95, E, 1.15), l: V(6.2, 1.15, 2.95), via: [[V(4.62, E, -1.9), V(4.7, 1.3, 2)], [V(4.6, E, -0.1), V(5, 1.25, 4)]] },
  { id: 'comedor', p: V(3.8, E, 3.4), l: V(5.3, 0.85, 5.7) },
  { id: 'habitacion-1', p: V(2.7, E, 3.3), l: V(0.9, 0.7, 1.1), via: [[V(3.72, E, 3.58), V(2, 1.2, 3.4)], [V(3.1, E, 3.5), V(1, 1, 2.4)]] },
  { id: 'bano', p: V(2.72, E, 4.62), l: V(0.9, 1.05, 5.6), via: [[V(1.9, E, 3.35), V(1.55, 1.2, 4.8)], [V(1.6, E, 4.0), V(1.7, 1.1, 6)], [V(1.85, E, 4.6), V(1.9, 1.1, 6)]] },
  { id: 'habitacion-2', p: V(2.45, E, 6.62), l: V(0.7, 0.9, 8.9), via: [[V(3.2, E, 4.7), V(5, 1.2, 5.2)], [V(3.7, E, 5.2), V(4, 1.2, 7)], [V(3.72, E, 6.45), V(2.4, 1.2, 6.8)], [V(3.1, E, 6.6), V(1, 1, 7.6)]] },
  { id: 'sala', p: V(3.8, E, 6.3), l: V(5.7, 0.75, 8.1), via: [[V(3.1, E, 6.6), V(5, 1.1, 6.7)]] },
  { id: 'fachada', p: V(7.4, 2.1, 19.9), l: V(6.3, 1.95, 10), via: [[V(4.04, E, 7.4), V(5, 1.2, 9.6)], [V(4.6, E, 8.95), V(5.9, 1.4, 11)], [V(5.9, E, 9.75), V(6, 1.5, 14)], [V(6.1, E, 12.5), V(6.6, 1.6, 20)], [V(6.8, E, 17.6), V(9.5, 1.6, 21)], [V(7.6, 1.9, 19.2), V(12, 1.8, 20)]] },
  { id: 'vivienda-2', p: V(9.0, E, 8.95), l: V(7.6, 0.95, 5.2), via: [[V(7.6, E, 17), V(7.2, 1.6, 10)], [V(7.1, E, 11.6), V(7.3, 1.4, 6)], [V(7.25, E, 9.7), V(8, 1.2, 5)]] },
  { id: 'final', p: V(-3.5, 14, 27.5), l: V(6.56, 0, 5.2), alto: { p: V(6.56, 25, 33), l: V(6.56, 0, 5.6) }, via: [[V(8.6, 4.6, 8.6), V(7.6, 0, 4)], [V(6.5, 10.5, 20), V(6.56, 0, 5)]] },
];

// [título, texto] de cada parada; la primera y la última son las portadas.
// plano: [parada, nombre, x, z, ancho, fondo]. luces: [x, y, z, fuerza]; la 0, 2, 3 y 4 son las que se apagan.
export const DISENOS = [
  {
    id: 'casa', nombre: 'Casa de tres habitaciones', corto: 'Casa', dato: '3 habitaciones, 2 baños, cocina con isla',
    construir: buildHouse, muebles: MUEBLES, paradas: CASA_STOPS,
    textos: [
      ['Casa de tres habitaciones', 'Desliza para acercarte, abrir la puerta y recorrerla por dentro, cuarto por cuarto.'],
      ['Entrada', 'Un camino de losas cruza el jardín hasta la puerta de nogal. Acércate y se abre.'],
      ['Sala', 'Dos sofás azul marino frente a frente, mesa de centro y televisor sobre un panel de nogal.'],
      ['Comedor', 'Mesa de vidrio para seis, entre la sala y la cocina. No hay muros que corten la luz.'],
      ['Cocina', 'Muebles de nogal en L, ventana sobre el fregadero e isla de cuarzo en el centro.'],
      ['Habitación principal', 'Clóset abierto junto a la entrada y baño propio al fondo.'],
      ['Baño privado', 'Ducha con mampara, lavamanos sobre mueble de nogal y ventana alta. Solo se entra desde la habitación principal.'],
      ['Baño compartido', 'Da al pasillo, a un paso de la sala y de la segunda habitación.'],
      ['Segunda habitación', 'La cama queda entre dos lámparas y la ventana lateral ilumina todo el cuarto.'],
      ['Tercera habitación', 'Mira al jardín del frente y tiene puerta directa a la sala.'],
      ['Ahora, a tu ritmo', 'Camina por la casa sin guía: entra donde quieras y mira a tu alrededor.']
    ],
    plano: [
      ['sala', 'Sala', 0, 8, 5.6, 6],
      ['comedor', 'Comedor', 0, 4.6, 5.6, 3.4],
      ['cocina', 'Cocina', 0, 0, 5.6, 4.6],
      ['bano-1', 'Baño privado', 5.6, 0, 4.8, 2.1],
      ['habitacion-1', 'Habitación principal', 5.6, 2.1, 4.8, 3.4],
      ['bano-2', 'Baño compartido', 6.95, 5.5, 3.45, 2],
      ['habitacion-2', 'Segunda habitación', 5.6, 7.5, 4.8, 3.6],
      ['habitacion-3', 'Tercera habitación', 5.6, 11.1, 4.8, 3.8]
    ],
    luces: [[3.05, 1.7, 3.4, 2.2], [2.7, 1.9, 10.4, 1.5], [8.6, 1.5, 3.8, 1.2], [8.75, 1.5, 8.4, 1.1], [8.8, 1.5, 12.9, 1.2], [8.4, 2.1, 1, 1.5], [8.4, 2.1, 6.4, 1.5]],
    hojas: [[0.6, 1.4, 14], [0, 1.4, 6.2], [8.4, 1.4, 15]],
    centro: [5.2, 7.5], sonda: [3.6, 1.5, 8], puerta: [4.7, 14], caminar: [4.7, 17.5],
    techado: [[0, 5.6, 0, 14], [5.6, 10.4, 0, 14.9]],
    sitio: {
      cx: 5.2, cz: 7, rx: 15.5, rz: 17, fondo: 0, frente: 15, limites: [-5, 15.5, -5, 23],
      dentro: (x, z) => x > -0.35 && x < 10.75 && z > -1.3 && z < 16.1 && !(x < 5.4 && z > 15.2),
      camino: (x, z) => Math.abs(x - 4.7) < 0.68 && z > 14 && z < 18.6,
      despejado: (x, z) => (x < 4 && x > -19 && z > 0 && z < 40) || (z > 15 && Math.abs(x - 3) < 19 && z < 40),
      hierba: [-9, 19, -6, 24], tapas: tapas('casa'),
      arriates: [[-0.05, 3.75, 14.65], [5.6, 10.6, 15.55], [-0.3, 10.7, -0.75]],
      grandes: [[0, 15.1, 1.25], [3.65, 15.1, 1.05], [5.75, 15.95, 1.05], [10.55, 15.95, 1.3], [-0.5, -0.9, 1.5], [10.9, -0.8, 1.5]],
    },
    tele: [[-4.5, 2.1, 21.5], [4.6, 1.7, 13]],
    cuartosLuz: [[0, 5.6, 0, 14, 2.7, 0], [5.6, 6.95, 5.5, 7.5, 2.7, 1], [6.95, 10.4, 5.5, 7.5, 2.7, 2], [5.6, 10.4, 2.1, 5.5, 2.7, 3], [5.6, 10.4, 0, 2.1, 2.7, 4], [5.6, 10.4, 7.5, 11.1, 2.7, 5], [5.6, 10.4, 11.1, 14.9, 2.7, 6]],
  },
  {
    id: 'apartamento', nombre: 'Apartamento con terraza', corto: 'Apartamento', dato: '3 habitaciones, 2 baños, galería y terraza',
    construir: buildApartment, muebles: MUEBLES_APTO, paradas: APTO_STOPS, ancho: true,
    textos: [
      ['Apartamento con terraza', 'Un diseño largo, con piso de madera en espiga. Desliza para entrar y recorrerlo cuarto por cuarto.'],
      ['Entrada', 'La puerta de nogal da directo al comedor. Acércate y se abre.'],
      ['Sala', 'Sofá gris, mesas nido y un ventanal con balcón a la derecha.'],
      ['Galería', 'Dos sillones redondos junto al ventanal, entre la sala y la terraza.'],
      ['Terraza', 'Piso terracota al aire libre, con sofá, mesas bajas y una planta.'],
      ['Comedor', 'Mesa de nogal para seis en el centro del apartamento.'],
      ['Cocina', 'Compacta y en L: muebles blancos abajo, nogal arriba y cubierta de cuarzo.'],
      ['Tercera habitación', 'Dos camas individuales y una cómoda, para niños o visitas.'],
      ['Baño compartido', 'Da al pasillo, con ducha de mampara y lavamanos sobre nogal.'],
      ['Segunda habitación', 'Cama matrimonial, cómoda y escritorio junto a la entrada.'],
      ['Habitación principal', 'Al fondo del pasillo, con clóset abierto y baño propio.'],
      ['Baño privado', 'Tina exenta bajo la ventana. Solo se entra desde la habitación principal.'],
      ['Ahora, a tu ritmo', 'Camina por el apartamento sin guía: entra donde quieras y mira a tu alrededor.'],
    ],
    plano: [
      ['habitacion-1', 'Habitación principal', 0, 6, 4.9, 4.3], ['bano-1', 'Baño privado', 2.4, 3.9, 2.5, 2.1], ['habitacion-2', 'Segunda habitación', 4.9, 4.5, 2.8, 4.4],
      ['bano-2', 'Baño compartido', 7.7, 7, 2.5, 1.9], ['habitacion-3', 'Tercera habitación', 10.2, 5.9, 2.5, 3], ['comedor', 'Comedor y pasillo', 4.9, 8.9, 7.8, 1.4],
      ['comedor', 'Comedor', 12.7, 5.9, 3.9, 4.4], ['cocina', 'Cocina', 14.6, 4.2, 2, 2.2], ['sala', 'Sala', 16.6, 6.2, 3.6, 4.1], ['galeria', 'Galería', 16.6, 3.6, 3.6, 2.6], ['terraza', 'Terraza', 17, 0.2, 3.2, 3.4],
    ],
    luces: [[14.6, 1.7, 7.6, 2.2], [18.6, 1.9, 8.3, 1.5], [1.4, 1.5, 8, 1.2], [6.2, 1.5, 6.3, 1.1], [11.4, 1.8, 7.4, 1.1], [3.5, 2.1, 5, 1.3], [8.7, 2.1, 8, 1.3]],
    hojas: [[1.5, 1.4, 10.3], [7, 1.4, 10.3], [14, 1.4, 10.3], [18.4, 0, 1.6]],
    centro: [10.1, 5.4], sonda: [15.9, 1.5, 9.2], puerta: [15.68, 10.3], caminar: [15.68, 14.6],
    techado: ROOMS,
    sitio: {
      cx: 10.1, cz: 6.5, rx: 20, rz: 15, fondo: 0.2, frente: 11.4, limites: [-5, 25.5, -5, 19],
      dentro: (x, z) => RECTS.some((r) => x > r[0] - 0.35 && x < r[1] + 0.35 && z > r[2] - 0.35 && z < r[3] + 0.35) || BEDS.some((b) => x > b[0] && x < b[1] && Math.abs(z - b[2]) < 0.5) || (x > 20 && x < 21.1 && z > 7.3 && z < 9.5),
      camino: (x, z) => Math.abs(x - 15.68) < 0.8 && z > 10 && z < 14.3,
      despejado: (x, z) => (z > 8 && x > -17 && x < 40 && z < 44) || (x > 20 && x < 42 && z > -10 && z < 44),
      hierba: [-7, 27, -5, 21], tapas: tapas('apartamento'),
      arriates: BEDS,
      grandes: [[0.1, 11.3, 1.2], [14.4, 11.25, 1.05], [17, 11.3, 1.05], [20.2, 11.3, 1.3], [5.1, 3.4, 1.3], [14.2, 3.3, 1.3], [8.6, 5.6, 1.4], [9.6, 5.2, 1.2]],
    },
    tele: [[7, 2.2, 21], [15, 1.5, 9]],
    // Comedor, pasillo y cocina se abren entre sí: comparten grupo y se funden en el borde
    cuartosLuz: [
      [12.7, 16.6, 5.9, 10.3, 2.7, 0, [0.16, 0, 0.16, 0]], [4.9, 12.7, 8.9, 10.3, 2.7, 0, [0, 0.16, 0, 0]], [14.6, 16.6, 4.2, 5.9, 2.7, 0, [0, 0, 0, 0.16]],
      [16.6, 20.2, 6.2, 10.3, 2.7, 1], [16.6, 20.2, 3.6, 6.2, 2.7, 2], [0, 4.9, 6, 10.3, 2.7, 3], [2.4, 4.9, 3.9, 6, 2.7, 4], [4.9, 7.7, 4.5, 8.9, 2.7, 5], [7.7, 10.2, 7, 8.9, 2.7, 6], [10.2, 12.7, 5.9, 8.9, 2.7, 7],
    ],
  },
  {
    id: 'sanjuan', nombre: 'Dúplex San Juan', corto: 'Dúplex San Juan', dato: 'Dos viviendas en espejo, terrazas y piscina',
    construir: buildSanJuan, extras: true, muebles: MUEBLES_SANJUAN, paradas: SANJUAN_STOPS,
    textos: [
      ['Dúplex San Juan', 'Dos viviendas iguales, en espejo, con terraza techada y piscina. Desliza para entrar por el patio.'],
      ['Piscina', 'Seis por tres metros, repartidos entre las dos viviendas por el muro medianero.'],
      ['Terraza', 'Cerchas de acero y lámina a la vista, frontón de listones y mesa con bancas.'],
      ['Cocina', 'Lineal sobre el muro de bloque, con repisa iluminada y desayunador de cemento.'],
      ['Comedor', 'Mesa de madera para cuatro bajo el cielo inclinado.'],
      ['Habitación principal', 'Se abre a la terraza y tiene paso directo al baño.'],
      ['Baño', 'Un tragaluz baña la ducha. Lavamanos de cemento pulido con repisa.'],
      ['Segundo dormitorio', 'Litera, armario y escritorio junto a la ventana de la calle.'],
      ['Sala', 'Sofá claro contra el bloque visto, mesa de centro y alfombra de yute.'],
      ['Fachada', 'Bloque visto, frontón de madera y estacionamiento para dos autos por vivienda.'],
      ['Segunda vivienda', 'La misma distribución, reflejada al otro lado del muro.'],
      ['Ahora, a tu ritmo', 'Camina por las dos viviendas sin guía: entra donde quieras y mira a tu alrededor.'],
    ],
    plano: [
      ['piscina', 'Piscina', 3.56, 0, 6, 3], ['terraza', 'Terraza', 0, 3, 6.56, 3.95], ['cocina', 'Cocina', 3.16, 6.95, 3.4, 3.7], ['comedor', 'Comedor', 3.16, 10.65, 3.4, 2.3], ['sala', 'Sala', 3.16, 12.95, 3.4, 4],
      ['habitacion-1', 'Habitación principal', 0, 6.95, 3.16, 4.1], ['bano', 'Baño', 0, 11.05, 3.16, 1.9], ['habitacion-2', 'Segundo dormitorio', 0, 12.95, 3.16, 4],
      ['vivienda-2', 'Segunda vivienda', 6.56, 3, 6.56, 13.95], ['fachada', 'Estacionamiento', 0, 16.95, 13.12, 5.2],
    ],
    planoZ: -6.95,
    luces: [[6.1, 0.9, 6.3, 1.1], [1.7, 1.9, 7.8, 0], [0.42, 0.85, 1.5, 0.9], [7.02, 0.9, 6.3, 1.1], [12.7, 0.85, 1.5, 0.9], [6.0, 0.6, -0.6, 0.8], [7.1, 0.6, -0.6, 0.8]],
    centro: [6.56, 3.2], sonda: [4.1, 1.5, 4.6], puerta: [5.9, 10], caminar: [6.1, 17.4],
    // El sol entra por el patio, como en las imágenes de referencia
    hojas: [[1.5, 0.5, -2.2], [5.5, 0.5, -4.6], [10.5, 0.5, -2.6]],
    sol: { dia: [-10, 11.5, -15], atardecer: [-11, 6.4, -19.5], noche: [-9, 16, -14] },
    techado: [[0, 13.12, 0, 10]],
    sitio: {
      cx: 6.56, cz: 4, rx: 15.5, rz: 19, fondo: -7.25, frente: 15.4, limites: [-4, 17, -7.1, 20],
      dentro: (x, z) => x > -0.3 && x < 13.42 && z > -7.45 && z < 15.65 && !((x < 3 || x > 10.1) && x > 0.1 && x < 13 && z > -7.1 && z < -4),
      camino: () => false,
      despejado: (x, z) => (Math.abs(x - 6.56) < 13 && z > -34 && z < 0) || (z > 12 && x > -16 && x < 26 && z < 42),
      hierba: [-7, 20, -12, 22], arriates: [], grandes: [],
    },
    tele: [[6.5, 3.4, -13], [6.5, 1.4, 0]],
    cuartosLuz: [0, 1].flatMap((b) => [[3.16, 6.56, 0, 10, 3.84, 0], [0, 3.16, 0, 4.1, 3.27, 1], [0, 3.16, 4.1, 6, 3.27, 2], [0, 3.16, 6, 10, 3.27, 3], [0, 6.56, -3.95, 0, 4.0, 4, [0, 0, 0.16, 0]]]
      .map(([x0, x1, z0, z1, a, g, o]) => (b ? [13.12 - x1, 13.12 - x0, z0, z1, a, g + 5, o] : [x0, x1, z0, z1, a, g, o]))),
  },
];
