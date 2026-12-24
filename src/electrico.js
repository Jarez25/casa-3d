// Proyecto eléctrico de cada diseño: salidas, circuitos, tablero, alimentador y demanda.
// Sin dependencias de la vista 3D: de aquí salen los planos, el PDF y las placas que se ven en los muros.
// Base: 120/240 V, 1 fase, 3 hilos, 60 Hz. Criterios del NEC 2023 (NFPA 70).
import * as casa from './plano-casa.js';
import * as apto from './plano-apto.js';
import * as sanjuan from './plano-sanjuan.js';

const N = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
const FACE = 0.08; // del eje del muro a su cara

// Conductor de cobre THHN/THWN-2: resistencia (ohm/km, NEC cap. 9 tabla 9) y capacidad a 60/75 °C
const CU = {
  14: { r: 10.2, a: 15 }, 12: { r: 6.6, a: 20 }, 10: { r: 3.9, a: 30 }, 8: { r: 2.56, a: 40 },
  4: { r: 1.02 }, 2: { r: 0.66 }, 1: { r: 0.52 }, '2/0': { r: 0.33 },
};
const HILO = { 15: 14, 20: 12, 25: 10, 30: 10, 40: 8 };
const TIERRA = { 15: 14, 20: 12, 25: 10, 30: 10, 40: 10 }; // NEC tabla 250.122
// Principal → fase (tabla 310.12), conductor al electrodo (250.66), tierra del alimentador (250.122)
const SERVICIO = [[100, 4, 8, 8], [125, 2, 8, 6], [150, 1, 6, 6], [200, '2/0', 4, 6]];

// tipo de circuito: [descripción, polos, amperios, protección]
const D = {
  casa: {
    ...casa,
    clave: 'CASA', nombre: 'Casa de tres habitaciones', ancho: 10.4, fondo: 14.9, area: 150,
    tablero: { x: 5.6, z: 12.6, n: 'w' }, medidor: { x: 5.6, z: 14.5, n: 'w' },
    principal: [5.17, 14, 0.95, Math.PI / 2],
    cuartos: [
      { n: 'Sala', at: [3.3, 11.0] }, { n: 'Comedor', at: [2.8, 6.6] }, { n: 'Cocina', at: [2.2, 1.35] }, { n: 'Pasillo', at: [6.28, 7.0] },
      { n: 'Habitación 1', at: [8.9, 4.6] }, { n: 'Habitación 2', at: [8.1, 10.0] }, { n: 'Habitación 3', at: [8.1, 13.7] }, { n: 'Baño 1', at: [9.6, 1.8] }, { n: 'Baño 2', at: [8.45, 7.1] },
    ],
    // Mobiliario fijo, solo como referencia en el plano
    fijos: [[0.08, 3.6, 0.08, 0.7], [0.08, 0.7, 0.7, 3.7], [3.64, 4.56, 0.08, 0.8], [4.61, 5.47, 0.08, 0.7], [2.05, 4.05, 2.85, 3.95], [5.7, 6.95, 0.08, 2.02], [9.3, 10.32, 5.58, 7.42], [7.3, 8.4, 0.08, 0.6], [8.05, 8.95, 5.58, 6.1], [9.16, 9.54, 0.08, 0.76], [7.36, 7.74, 5.58, 6.26], [5.7, 6.24, 2.3, 4.5], [5.7, 6.24, 8.6, 10.9], [5.7, 6.24, 12.45, 14.7]],
    // Tomas sobre muro, calculadas con la regla de 1.80 m (210.52(A)). `sin`: tramos con mueble fijo
    muros: [
      { poly: [[0, 0], [5.6, 0], [5.6, 14], [0, 14]], sin: [['x', 0, 0, 5.5], ['z', 0, 0, 3.7]], c: (x, z) => (z < 8 ? (x < 2.8 ? 'CB' : 'CA') : 'TS') },
      { poly: [[5.6, 2.1], [10.4, 2.1], [10.4, 5.5], [5.6, 5.5]], sin: [['z', 5.6, 2.3, 4.5]], c: () => 'T1' },
      { poly: [[5.6, 7.5], [10.4, 7.5], [10.4, 11.1], [5.6, 11.1]], sin: [['z', 5.6, 8.6, 10.9]], c: () => 'T2' },
      { poly: [[5.6, 11.1], [10.4, 11.1], [10.4, 14.9], [5.6, 14.9]], sin: [['z', 5.6, 12.45, 14.7]], c: () => 'T3' },
    ],
    // [tipo, x, z, hacia dónde mira, circuito, altura, nota]
    salidas: [
      ['gfci', 1.0, 0.08, 's', 'CA', 1.05], ['gfci', 1.7, 0.08, 's', 'CA', 1.05], ['gfci', 0.08, 1.2, 'e', 'CA', 1.05],
      ['gfci', 3.1, 0.08, 's', 'CB', 1.05], ['gfci', 0.08, 3.1, 'e', 'CB', 1.05], ['piso', 3.7, 3.4, 's', 'CB', 0.94, 'EMERGENTE'],
      ['gfci', 8.62, 0.08, 's', 'BA', 1.1], ['gfci', 9.12, 5.58, 's', 'BA', 1.1],
      ['wp', 3.4, -0.08, 'n', 'EX', 0.5], ['wp', 2.1, 14.08, 's', 'EX', 0.5], ['wp', 10.48, 6.4, 'e', 'EX', 0.5], ['wp', -0.08, 7.3, 'w', 'EX', 0.5],
      ['wp', 0.9, -0.08, 'n', 'LA', 1.1, 'LAVADORA'],
      ['esp', 4.1, 0.08, 's', 'RE', 0.6, 'REF'], ['esp', 2.72, 0.08, 's', 'LP', 0.4, 'LAVAP.'], ['esp', 4.72, 0.08, 's', 'MO', 1.5, 'MICRO'], ['esp', 0.08, 2.05, 'e', 'CG', 0.4, 'ENC.'], ['esp', 0.08, 2.4, 'e', 'CG', 1.9, 'CAMP.'],
      ['240', 5.34, 0.08, 's', 'HO', 0.5, 'HORNO'], ['ca', 6.3, -0.08, 'n', 'CA2', 1.4],
      ['ac', 10.48, 2.7, 'e', 'A1', 2.2], ['ac', 10.48, 8.1, 'e', 'A2', 2.2], ['ac', 10.48, 11.6, 'e', 'A3', 2.2], ['ac', -0.08, 9.4, 'w', 'AS', 2.2],
    ],
    luces: {
      a: { c: 'L1', p: [0, 1, 2, 3] }, b: { c: 'L1', col: [[2.5, 3.4], [3.6, 3.4]] }, c: { c: 'L1', p: [4, 5] }, d: { c: 'L1', p: [6, 7] },
      e: { c: 'L1', pared: [[3.75, 14.08, 's']] }, f: { c: 'L1', pared: [[5.4, -0.08, 'n']] }, g: { c: 'L2', p: [17] },
      h: { c: 'L2', p: [8, 9] }, i: { c: 'L2', p: [10, 11] }, j: { c: 'L2', p: [12, 13] }, k: { c: 'L2', p: [14, 15] }, l: { c: 'L2', pared: [[7.85, 0.08, 's']] },
      m: { c: 'L2', p: [16] }, n: { c: 'L2', pared: [[8.5, 5.58, 's']] }, o: { c: 'L2', extractor: [[9.75, 6.9]] },
    },
    apagadores: [
      [5.52, 5.62, 'w', 'a b f'], [5.52, 7.4, 'w', 'c3 d3'], [3.98, 13.92, 'n', 'c3 d3 e'], [5.68, 7.3, 'e', 'g'], [6.88, 5.42, 'n', 'h'], [6.88, 7.58, 's', 'i'], [5.68, 12.32, 'e', 'j'],
      [8.18, 2.02, 'n', 'k l'], [7.03, 5.92, 'e', 'm n o'],
    ],
    humo: [[7.4, 3.2], [7.6, 9.0], [7.4, 12.2], [6.28, 5.95], [4.9, 10.1]],
    circuitos: {
      L1: ['Iluminación: sala, comedor, cocina y exterior', 1, 15, 'AFCI'], L2: ['Iluminación: habitaciones, baños, pasillo; detectores', 1, 15, 'AFCI'],
      TS: ['Tomas: sala', 1, 20, 'AFCI'], T1: ['Tomas: habitación 1', 1, 20, 'AFCI'], T2: ['Tomas: habitación 2', 1, 20, 'AFCI'], T3: ['Tomas: habitación 3', 1, 20, 'AFCI'],
      CA: ['Pequeños aparatos A: cocina y comedor', 1, 20, 'AFCI+GFCI', 1500], CB: ['Pequeños aparatos B: cocina, isla y comedor', 1, 20, 'AFCI+GFCI', 1500],
      BA: ['Tomas: baños 1 y 2', 1, 20, 'GFCI'], LA: ['Lavadora (prevista, patio trasero)', 1, 20, 'GFCI', 1500], EX: ['Tomas exteriores', 1, 20, 'GFCI'],
      RE: ['Refrigerador', 1, 20, 'AFCI+GFCI', 800], LP: ['Lavaplatos (previsto)', 1, 20, 'AFCI+GFCI', 1200], MO: ['Microondas empotrado', 1, 20, 'AFCI+GFCI', 1200], CG: ['Cocina de gas (encendido) y campana', 1, 20, 'AFCI+GFCI', 300],
      HO: ['Horno empotrado', 2, 20, 'GFCI', 3600, true], CA2: ['Calentador de agua (previsto)', 2, 30, 'Normal', 4500],
      A1: ['Aire acond. hab. 1, 12,000 BTU/h', 2, 20, 'GFCI', 1200], A2: ['Aire acond. hab. 2, 12,000 BTU/h', 2, 20, 'GFCI', 1200], A3: ['Aire acond. hab. 3, 12,000 BTU/h', 2, 20, 'GFCI', 1200], AS: ['Aire acond. sala, 24,000 BTU/h', 2, 25, 'GFCI', 2400],
    },
    fijas: ['CA2', 'LP', 'MO', 'CG'], coccion: 'HO', aires: ['A1', 'A2', 'A3', 'AS'],
  },
  apartamento: {
    ...apto,
    barandas: [[20.2, 0.2, 20.2, 3.6]],
    clave: 'APTO', nombre: 'Apartamento con terraza', ancho: 20.2, fondo: 10.3, area: 106.5,
    tablero: { x: 14.55, z: 10.3, n: 'n' }, medidor: { x: 16.75, z: 10.3, n: 's' },
    principal: [16.12, 10.3, 0.9, Math.PI / 2],
    cuartos: [
      { n: 'Habitación 1', at: [2.5, 8.3] }, { n: 'Baño 1', at: [4.18, 5.85] }, { n: 'Habitación 2', at: [6.3, 6.7] }, { n: 'Baño 2', at: [9.6, 8.4] }, { n: 'Habitación 3', at: [11.45, 7.4] },
      { n: 'Pasillo', at: [7.5, 9.98] }, { n: 'Comedor', at: [13.65, 6.75] }, { n: 'Cocina', at: [15.5, 6.2] }, { n: 'Sala', at: [18.4, 8.4] }, { n: 'Galería', at: [18.9, 5.6] }, { n: 'Terraza', at: [18.6, 1.9] },
    ],
    fijos: [[14.69, 15.35, 4.28, 4.9], [15.36, 16.52, 4.28, 4.9], [15.92, 16.52, 4.9, 6.27], [4.08, 4.8, 4.05, 5.67], [2.62, 3.48, 3.98, 4.5], [3.63, 4.01, 3.98, 4.66], [7.84, 8.56, 7.08, 7.6], [8.71, 9.09, 7.08, 7.76], [9.3, 10.12, 7.08, 8.82], [4.27, 4.81, 6.2, 8.5]],
    muros: [
      { poly: [[0, 6], [4.9, 6], [4.9, 10.3], [0, 10.3]], sin: [['z', 4.9, 6.2, 8.5]], c: () => 'T1' },
      { poly: [[4.9, 4.5], [7.7, 4.5], [7.7, 8.9], [4.9, 8.9]], c: () => 'T2' },
      { poly: [[10.2, 5.9], [12.7, 5.9], [12.7, 8.9], [10.2, 8.9]], c: () => 'T2' },
      { poly: [[4.9, 8.9], [12.7, 8.9], [12.7, 5.9], [14.6, 5.9], [14.6, 4.2], [16.6, 4.2], [16.6, 10.3], [4.9, 10.3]], sin: [['z', 14.6, 4.2, 5], ['x', 4.2, 14.6, 16.6], ['z', 16.6, 4.2, 6.27]], c: (x, z) => (x < 12.6 ? 'TP' : x < 14.65 && z < 9 ? 'CA' : 'CB') },
      { poly: [[16.6, 6.2], [20.2, 6.2], [20.2, 10.3], [16.6, 10.3]], c: () => 'TS' },
      { poly: [[16.6, 3.6], [20.2, 3.6], [20.2, 6.2], [16.6, 6.2]], c: () => 'TS' },
    ],
    salidas: [
      ['gfci', 16.2, 4.28, 's', 'CA', 1.05], ['gfci', 16.52, 5.95, 'w', 'CB', 1.05], ['gfci', 3.56, 3.98, 's', 'BA', 1.1], ['gfci', 8.62, 7.08, 's', 'BA', 1.1],
      ['wp', 12, 10.38, 's', 'EX', 0.5], ['wp', -0.08, 7.75, 'w', 'EX', 0.5], ['wp', 9.7, 6.92, 'n', 'EX', 0.5], ['wp', 17.08, 1.5, 'e', 'EX', 0.5], ['wp', 20.28, 6.4, 'e', 'EX', 0.5],
      ['wp', 14.35, 5.82, 'n', 'LA', 1.1, 'LAVADORA'], ['esp', 15.02, 4.28, 's', 'RE', 0.6, 'REF'], ['esp', 16.52, 5.52, 'w', 'CG', 1.9, 'CAMP.'],
      ['240', 16.52, 5.12, 'w', 'HO', 0.2, 'COCINA'], ['ca', 8.1, 6.92, 'n', 'CA2', 1.4],
      ['ac', -0.08, 7.1, 'w', 'A1', 2.2], ['ac', 5.25, 4.42, 'n', 'A2', 2.2], ['ac', 10.5, 5.82, 'n', 'A3', 2.2], ['ac', 20.28, 6.9, 'e', 'AS', 2.2],
    ],
    luces: {
      a: { c: 'L1', p: [13, 14] }, b: { c: 'L1', col: [[14.6, 7.2], [14.6, 8.0]] }, c: { c: 'L2', p: [10, 11, 12] }, d: { c: 'L2', p: [0, 1, 2, 3] }, e: { c: 'L1', pared: [[14.95, 10.38, 's']] },
      f: { c: 'L2', p: [5, 6] }, g: { c: 'L2', p: [8, 9] }, h: { c: 'L2', p: [4] }, i: { c: 'L2', pared: [[3.05, 3.98, 's']] }, j: { c: 'L2', p: [7] }, k: { c: 'L2', pared: [[8.2, 7.08, 's']] },
      l: { c: 'L1', p: [15] }, m: { c: 'L1', p: [16, 17, 18, 19] }, n: { c: 'L1', p: [20] }, o: { c: 'L1', pared: [[18.75, 3.52, 'n']] }, q: { c: 'L1', pared: [[12.95, 5.82, 'n']] },
    },
    apagadores: [
      [15.05, 10.22, 'n', 'a3 b e'], [12.78, 8.72, 'e', 'a3 c3'], [5.2, 8.98, 's', 'c3'], [4.82, 8.95, 'w', 'd'], [5.76, 8.82, 'n', 'f'], [11.54, 8.82, 'n', 'g'], [3.56, 5.92, 'n', 'h i'], [8.86, 8.82, 'n', 'j k'],
      [14.68, 5.5, 'e', 'l q'], [16.68, 7.72, 'e', 'm3'], [17.68, 6.28, 's', 'm3'], [17.68, 6.12, 'n', 'n'], [18.58, 3.68, 's', 'o'],
    ],
    humo: [[2.5, 7.0], [6.3, 7.2], [11.0, 7.0], [7.4, 9.6], [18.4, 7.6]],
    circuitos: {
      L1: ['Iluminación: sala, galería, comedor, cocina y exterior', 1, 15, 'AFCI'], L2: ['Iluminación: habitaciones, baños, pasillo; detectores', 1, 15, 'AFCI'],
      TS: ['Tomas: sala y galería', 1, 20, 'AFCI'], T1: ['Tomas: habitación 1', 1, 20, 'AFCI'], TP: ['Tomas: pasillo', 1, 20, 'AFCI'], T2: ['Tomas: habitaciones 2 y 3', 1, 20, 'AFCI'],
      CA: ['Pequeños aparatos A: cocina y comedor', 1, 20, 'AFCI+GFCI', 1500], CB: ['Pequeños aparatos B: cocina y comedor', 1, 20, 'AFCI+GFCI', 1500],
      BA: ['Tomas: baños 1 y 2', 1, 20, 'GFCI'], LA: ['Lavadora (prevista, patio)', 1, 20, 'GFCI', 1500], EX: ['Tomas exteriores y terraza', 1, 20, 'GFCI'],
      RE: ['Refrigerador', 1, 20, 'AFCI+GFCI', 800], CG: ['Campana', 1, 20, 'AFCI', 200],
      HO: ['Cocina eléctrica con horno', 2, 40, 'GFCI', 8000, true], CA2: ['Calentador de agua (previsto)', 2, 30, 'Normal', 4500],
      A1: ['Aire acond. hab. 1, 12,000 BTU/h', 2, 20, 'GFCI', 1200], A2: ['Aire acond. hab. 2, 12,000 BTU/h', 2, 20, 'GFCI', 1200], A3: ['Aire acond. hab. 3, 9,000 BTU/h', 2, 20, 'GFCI', 900], AS: ['Aire acond. sala, 18,000 BTU/h', 2, 25, 'GFCI', 1800],
    },
    fijas: ['CA2', 'CG'], coccion: 'HO', aires: ['A1', 'A2', 'A3', 'AS'],
  },
  // Vivienda típica del dúplex: la segunda es igual, en espejo, con su propio medidor y tablero
  sanjuan: {
    ...sanjuan,
    clave: 'SJ', nombre: 'Dúplex San Juan, vivienda típica', ancho: 6.56, fondo: 10, area: 66,
    tablero: { x: 3.16, z: 5.35, n: 'e' }, medidor: { x: 3.4, z: 10, n: 's' },
    principal: [6.38, 10, 0.94, Math.PI / 2],
    cuartos: [
      { n: 'Hab. principal', at: [1.5, 2.45] }, { n: 'Baño', at: [1.45, 4.5] }, { n: 'Dormitorio 2', at: [2.0, 7.75] }, { n: 'Cocina', at: [4.4, 2.3] }, { n: 'Comedor', at: [5.6, 4.6] }, { n: 'Sala', at: [4.75, 8.35] },
    ],
    fijos: [[5.8, 6.48, 0.12, 0.82], [5.86, 6.48, 0.85, 3.1], [4.97, 6.48, 3.1, 3.75], [0.09, 1.03, 4.18, 5.92], [1.23, 1.61, 5.16, 5.92], [1.79, 3.05, 5.42, 5.92], [0.1, 0.64, 2.9, 3.98], [0.15, 1.85, 6.09, 6.64], [0.11, 1.09, 7.52, 9.58]],
    muros: [
      { poly: [[3.16, 0], [6.56, 0], [6.56, 10], [3.16, 10]], sin: [['z', 6.56, 0, 3.75], ['x', 0, 5.8, 6.56]], c: (x, z) => (z < 4.2 ? 'CA' : z < 6.6 ? 'CB' : 'TS') },
      { poly: [[0, 0], [3.16, 0], [3.16, 4.1], [0, 4.1]], sin: [['z', 0, 2.9, 3.98]], c: () => 'T1' },
      { poly: [[0, 6], [3.16, 6], [3.16, 10], [0, 10]], sin: [['x', 6, 0.15, 1.85]], c: () => 'T2' },
    ],
    // Aires: cada salida es la de la evaporadora, dentro (h 2.32); las condensadoras van en el patio, no en el muro medianero
    salidas: [
      ['gfci', 6.48, 1.02, 'w', 'CA', 1.05], ['gfci', 6.48, 2.0, 'w', 'CB', 1.05], ['gfci', 6.48, 2.98, 'w', 'CA', 1.05], ['gfci', 6.48, 3.5, 'w', 'CB', 1.2], ['gfci', 1.72, 5.92, 'n', 'BA', 1.1],
      ['wp', 3.32, -0.08, 'n', 'EX', 0.5], ['wp', 5.2, 10.08, 's', 'EX', 0.5], ['wp', 0.3, -0.08, 'n', 'LA', 1.1, 'LAVADORA'],
      ['esp', 6.48, 0.47, 'w', 'RE', 0.6, 'REF'], ['esp', 6.48, 1.5, 'w', 'CG', 0.4, 'ENC.'],
      ['240', 1.15, 5.92, 'n', 'CA2', 2.1, 'CAL.'], ['240', -0.08, 0.35, 'w', 'PI', 0.5],
      ['ac', 0.08, 1.55, 'e', 'A1', 2.32], ['ac', 0.08, 8.55, 'e', 'A2', 2.32], ['ac', 6.48, 6.5, 'w', 'AS', 2.32],
    ],
    luces: {
      a: { c: 'L1', p: [7, 8, 9] }, b: { c: 'L1', p: [10] }, c: { c: 'L1', p: [11, 12, 13] }, d: { c: 'L1', pared: [[0.4, 10.08, 's'], [2.58, 10.08, 's'], [5.21, 10.08, 's']] }, e: { c: 'L1', pared: [[3.06, -0.08, 'n']] }, f: { c: 'L1', pared: [[6.48, 2.3, 'w']] },
      g: { c: 'L2', p: [0, 1, 2] }, h: { c: 'L2', p: [3, 4] }, i: { c: 'L2', pared: [[2.42, 5.92, 'n']] }, j: { c: 'L2', p: [5, 6, 14] }, k: { c: 'L2', extractor: [[1.55, 5.0]] },
    },
    apagadores: [
      [5.2, 9.92, 'n', 'c3 d'], [3.24, 4.13, 'e', 'a b c3'], [3.34, 0.08, 's', 'e f'], [3.08, 3.02, 'w', 'g'], [3.08, 5.3, 'w', 'h i k'], [3.08, 7.13, 'w', 'j'],
    ],
    humo: [[1.7, 1.7], [1.7, 8.0], [4.1, 4.6], [5.0, 8.9]],
    circuitos: {
      L1: ['Iluminación: sala, comedor, cocina y exterior', 1, 15, 'AFCI'], L2: ['Iluminación: habitaciones y baño; detectores', 1, 15, 'AFCI'],
      TS: ['Tomas: sala', 1, 20, 'AFCI'], T1: ['Tomas: habitación principal', 1, 20, 'AFCI'], T2: ['Tomas: dormitorio 2', 1, 20, 'AFCI'],
      CA: ['Pequeños aparatos A: cocina', 1, 20, 'AFCI+GFCI', 1500], CB: ['Pequeños aparatos B: cocina, desayunador y comedor', 1, 20, 'AFCI+GFCI', 1500],
      BA: ['Toma: baño', 1, 20, 'GFCI'], LA: ['Lavadora (prevista, terraza)', 1, 20, 'GFCI', 1500], EX: ['Tomas exteriores y terraza', 1, 20, 'GFCI'],
      RE: ['Refrigerador', 1, 20, 'AFCI+GFCI', 800], CG: ['Cocina de gas (encendido) y campana', 1, 20, 'AFCI+GFCI', 300],
      CA2: ['Calentador de paso (previsto)', 2, 30, 'GFCI', 5500], PI: ['Bomba y luz de piscina (solo vivienda 2)', 2, 20, 'GFCI', 1500],
      A1: ['Aire acond. hab. principal, 12,000 BTU/h', 2, 20, 'GFCI', 1200], A2: ['Aire acond. dormitorio 2, 9,000 BTU/h', 2, 20, 'GFCI', 900], AS: ['Aire acond. sala, 18,000 BTU/h', 2, 25, 'GFCI', 1800],
    },
    fijas: ['CA2', 'CG', 'PI'], coccion: null, aires: ['A1', 'A2', 'AS'],
  },
};

/** Tramos de muro de un cuarto, sin puertas ni muebles fijos, y dónde no cabe una toma */
export function tramos(d, { poly, sin = [] }) {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const signed = poly.reduce((s, [x, z], i) => { const [u, v] = poly[(i + 1) % poly.length]; return s + x * v - u * z; }, 0);
  const edges = [];
  let total = 0;
  poly.forEach(([x, z], i) => {
    const [u, v] = poly[(i + 1) % poly.length];
    const len = Math.abs(u - x) + Math.abs(v - z);
    const dir = z === v ? 'x' : 'z';
    const t = [Math.sign(u - x), Math.sign(v - z)];
    edges.push({ s: total, len, dir, at: dir === 'x' ? z : x, from: dir === 'x' ? x : z, sg: dir === 'x' ? t[0] : t[1], x, z, t, n: signed > 0 ? [-t[1], t[0]] : [t[1], -t[0]] });
    total += len;
  });
  const cut = [];
  const no = [];
  for (const e of edges) {
    no.push([e.s - 0.22, e.s + 0.22]);
    const add = (list, a, b) => {
      const [p, q] = [(a - e.from) * e.sg, (b - e.from) * e.sg].sort((m, n) => m - n);
      if (q > 0.001 && p < e.len - 0.001) list.push([e.s + Math.max(0, p), e.s + Math.min(e.len, q)]);
    };
    for (const [dir, at, , , ops = []] of d.MUROS) if (dir === e.dir && Math.abs(at - e.at) < 0.01) for (const o of ops) {
      if (!o.win) add(cut, o.a, o.b);
      else if (o.y0 < 0.5) add(no, o.a - 0.1, o.b + 0.1);
    }
    for (const [dir, at, a, b] of sin) if (dir === e.dir && at === e.at) add(cut, a, b);
  }
  // Ni debajo del tablero: su espacio de trabajo queda libre
  const k = d.tablero;
  for (const e of edges) if (e.at === (e.dir === 'x' ? k.z : k.x)) {
    const q = ((e.dir === 'x' ? k.x : k.z) - e.from) * e.sg;
    if (q > 0 && q < e.len) no.push([e.s + q - 0.58, e.s + q + 0.58]);
  }
  no.push([total - 0.22, total + 0.22]);
  cut.sort((a, b) => a[0] - b[0]);
  const runs = [];
  let c = cut[0][1];
  for (const [a, b] of [...cut.slice(1), [cut[0][0] + total, 0]]) {
    if (a - c > 0.6) runs.push([c, a]);
    c = Math.max(c, b);
  }
  const at = (s) => {
    const q = ((s % total) + total) % total;
    const e = edges.find((k) => q >= k.s && q <= k.s + k.len);
    const w = q - e.s;
    return { x: e.x + e.t[0] * w + e.n[0] * FACE, z: e.z + e.t[1] * w + e.n[1] * FACE, n: e.n };
  };
  const mal = (s) => { const q = ((s % total) + total) % total; return no.some(([a, b]) => q > a && q < b); };
  return { runs, at, mal, cx };
}

/** Reparte tomas para que ningún punto del muro quede a más de 1.80 m de una */
function reparte(d, room) {
  const { runs, at, mal } = tramos(d, room);
  const out = [];
  for (const [a, b] of runs) {
    for (let n = Math.ceil((b - a) / 3.6); n < 9; n++) {
      const pos = [];
      for (let i = 0; i < n; i++) {
        const s = a + ((i + 0.5) * (b - a)) / n;
        let k = 0;
        while (k < 40 && mal(s + k * 0.05) && mal(s - k * 0.05)) k++;
        const q = mal(s + k * 0.05) ? s - k * 0.05 : s + k * 0.05;
        if (q > a && q < b) pos.push(q);
      }
      const ok = pos.length && pos[0] - a <= 1.8 && b - pos[pos.length - 1] <= 1.8 && pos.every((q, i) => !i || q - pos[i - 1] <= 3.6);
      if (!ok) continue;
      for (const q of pos) {
        const p = at(q);
        out.push({ t: 'toma', x: p.x, z: p.z, n: p.n, c: room.c(p.x, p.z), h: 0.4 });
      }
      break;
    }
  }
  return out;
}

const VA = { spot: 12, colgante: 10, pared: 14, extractor: 30, humo: 5 };

function calcula(d) {
  // ---------- salidas ----------
  const tomas = d.muros.flatMap((r) => reparte(d, r)).concat(d.salidas.map(([t, x, z, n, c, h, nota]) => ({ t, x, z, n: N[n], c, h, nota })));
  const luces = [];
  for (const [g, L] of Object.entries(d.luces)) {
    for (const i of L.p ?? []) luces.push({ t: 'spot', x: d.SPOTS[i][0], z: d.SPOTS[i][1], g, c: L.c });
    for (const [x, z] of L.col ?? []) luces.push({ t: 'colgante', x, z, g, c: L.c });
    for (const [x, z, n] of L.pared ?? []) luces.push({ t: 'pared', x, z, n: N[n], g, c: L.c });
    for (const [x, z] of L.extractor ?? []) luces.push({ t: 'extractor', x, z, g, c: L.c });
  }
  const humo = d.humo.map(([x, z]) => ({ t: 'humo', x, z, c: 'L2' }));
  const apagadores = d.apagadores.map(([x, z, n, gs]) => ({ t: 'apagador', x, z, n: N[n], h: 1.2, g: gs.split(' ').map((k) => ({ id: k[0], tres: k[1] === '3' })) }));

  // ---------- circuitos ----------
  const T = d.tablero;
  const tab = { x: T.x + N[T.n][0] * FACE, z: T.z + N[T.n][1] * FACE };
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
  const circuitos = Object.entries(d.circuitos).map(([id, [nombre, polos, amp, prot, va, cuatro]]) => {
    const pts = [...tomas, ...luces, ...humo].filter((o) => o.c === id);
    // Recorrido: del tablero a la salida más cercana, y de ahí a la siguiente
    const ruta = [];
    const left = [...pts];
    let here = tab;
    let len = 1.1; // subida desde el tablero
    while (left.length) {
      left.sort((a, b) => dist(here, a) - dist(here, b));
      const next = left.shift();
      len += dist(here, next);
      ruta.push(next);
      here = next;
    }
    len += 2.6 - (here.h ?? 2.6);
    const carga = va ?? pts.reduce((s, o) => s + (VA[o.t] ?? 180), 0);
    const V = polos === 2 ? 240 : 120;
    const I = carga / V;
    // Caída por tramos: cada uno lleva solo la carga que queda aguas abajo
    let drop = 0;
    let from = tab;
    ruta.forEach((o, i) => {
      const L = dist(from, o) + (i ? 0 : 1.1) + (i === ruta.length - 1 ? 2.6 - (o.h ?? 2.6) : 0);
      drop += (2 * L * I * (1 - i / ruta.length)) / 1000 / V;
      from = o;
    });
    // Por encima del 3 % se sube un calibre
    let hilo = HILO[amp];
    if (drop * CU[hilo].r > 0.03) hilo -= 2;
    const vivos = polos === 2 ? 2 + (cuatro ? 1 : 0) : 2;
    return {
      id, nombre, polos, amp, prot, va: carga, I, hilo, ruta, len, V,
      caida: drop * CU[hilo].r * 100,
      conductor: `${vivos}#${hilo} + 1#${Math.min(TIERRA[amp], hilo === HILO[amp] ? 99 : hilo)} T`, tubo: amp >= 40 ? '3/4"' : '1/2"', cuatro,
    };
  });

  // ---------- tablero: impares a la izquierda, pares a la derecha; las filas alternan fase ----------
  const espacios = 40;
  const slots = Array(espacios + 1).fill(null);
  const fase = (s) => (Math.ceil(s / 2) % 2 ? 'A' : 'B');
  const suma = { A: 0, B: 0 };
  let s2 = 1;
  const spd = { id: 'DPS', nombre: 'Protector contra sobretensiones (DPS tipo 2)', polos: 2, amp: 20, prot: 'Normal', va: 0, I: 0, ruta: [], len: 0, caida: 0, conductor: 'Según fabricante', tubo: 'Integral' };
  for (const c of [spd, ...circuitos.filter((k) => k.polos === 2)]) {
    c.s = [s2, s2 + 2];
    c.s.forEach((k) => { slots[k] = c; });
    suma.A += c.va / 2;
    suma.B += c.va / 2;
    s2 += s2 % 2 ? 1 : 3;
  }
  for (const c of circuitos.filter((k) => k.polos === 1).sort((a, b) => b.va - a.va)) {
    const want = suma.A <= suma.B ? 'A' : 'B';
    let k = slots.findIndex((v, i) => i > 0 && !v && fase(i) === want);
    if (k < 0) k = slots.findIndex((v, i) => i > 0 && !v);
    slots[k] = c;
    c.s = [k];
    suma[fase(k)] += c.va;
  }
  for (const c of circuitos) c.num = c.s.join(',');
  spd.num = spd.s.join(',');
  const por = Object.fromEntries(circuitos.map((c) => [c.id, c]));

  // ---------- demanda, NEC 220 parte III ----------
  const general = Math.round(d.area * 33);
  const base = general + 3000 + 1500;
  const demG = 3000 + (base - 3000) * 0.35;
  const fijas = d.fijas.reduce((s, k) => s + por[k].va, 0);
  const fF = d.fijas.length >= 4 ? 0.75 : 1;
  const aires = d.aires.reduce((s, k) => s + por[k].va, 0);
  const motor = Math.max(...d.aires.map((k) => por[k].va)) * 0.25;
  const coccion = d.coccion ? por[d.coccion].va : 0;
  const total = demG + fijas * fF + coccion + aires + motor;
  const I = total / 240;
  const [principal, fase1, electrodo, tierra] = SERVICIO.find(([a]) => a >= I * 1.1);
  const med = { x: d.medidor.x + N[d.medidor.n][0] * FACE, z: d.medidor.z + N[d.medidor.n][1] * FACE };
  const Lal = dist(tab, med) + 3;
  return {
    ...d, tomas, luces, humo, apagadores, circuitos, por, spd, slots, espacios, fase, suma, tab, med, normalT: N[T.n], normalM: N[d.medidor.n],
    demanda: { general, base, demG, fijas, fF, aires, motor, coccion, total, I },
    servicio: { principal, fase: fase1, electrodo, tierra, L: Lal, caida: ((2 * Lal * I * CU[fase1].r) / 1000 / 240) * 100, tubo: '1 1/4"' },
  };
}

const hechos = {};
export const electrico = (id) => (hechos[id] ??= calcula(D[id]));
