// Proyecto hidrosanitario de cada diseño: agua fría, agua caliente, aguas negras y ventilación.
// Sin dependencias de la vista 3D. De aquí salen los planos, el PDF y las cajas y llaves que se ven afuera.
// Criterios del IPC 2021. Medidas en metros, diámetros en pulgadas, nivel 0.00 = piso terminado.
import { electrico } from './electrico.js';

const N = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

// Aparatos: unidades de consumo (tabla E103.3(2): fría, caliente, total), caudal mínimo en gpm (604.3),
// unidades de descarga (709.1), sifón, altura de la salida de agua y del desagüe
export const APARATOS = {
  IN: { n: 'Inodoro de tanque', uc: [2.2, 0, 2.2], q: 3, ud: 3, sifon: 4, h: 0.2 },
  LV: { n: 'Lavamanos', uc: [0.5, 0.5, 0.7], q: 0.8, ud: 1, sifon: 1.25, h: 0.55 },
  DU: { n: 'Ducha', uc: [1, 1, 1.4], q: 2.5, ud: 2, sifon: 2, h: 1.1 },
  TI: { n: 'Tina', uc: [1, 1, 1.4], q: 4, ud: 2, sifon: 1.5, h: 0.6 },
  FR: { n: 'Fregadero', uc: [1, 1, 1.4], q: 1.75, ud: 2, sifon: 1.5, h: 0.55 },
  LA: { n: 'Lavadora (prevista)', uc: [1, 0, 1], q: 4, ud: 2, sifon: 2, h: 1.1 },
  GR: { n: 'Grifo de manguera', uc: [0, 0, 0], q: 5, h: 0.6 },
  CA: { n: 'Calentador', uc: [0, 0, 0], q: 0, h: 1.4 },
};

// Caudal máximo probable con inodoros de tanque: tabla E103.3(3), [unidades, gpm]
const HUNTER = [[0, 0], [1, 3], [2, 5], [3, 6.5], [4, 8], [5, 9.4], [6, 10.7], [7, 11.8], [8, 12.8], [9, 13.7], [10, 14.6], [11, 15.4], [12, 16], [13, 16.5], [14, 17], [15, 17.5], [16, 18], [17, 18.4], [18, 18.8], [19, 19.2], [20, 19.6], [25, 21.5], [30, 23.3]];
const gpmDe = (u) => { const i = Math.max(1, HUNTER.findIndex(([a]) => a >= u)); const [[a, p], [b, q]] = [HUNTER[i - 1], HUNTER[i]]; return p + ((q - p) * (u - a)) / (b - a); };
const LPS = 0.0630902; // 1 gpm en L/s

// Diámetro interior en mm: PVC (1/2" SDR 13.5, resto SDR 17) y CPVC CTS SDR 11
const PVC = [[0.5, 18.2], [0.75, 23.5], [1, 29.5], [1.25, 37.2], [1.5, 42.6]];
const CPVC = [[0.5, 12.4], [0.75, 18.2], [1, 23.4], [1.25, 28.6]];
export const VMAX = 2; // m/s
export const PULG = { 0.5: '1/2"', 0.75: '3/4"', 1: '1"', 1.25: '1 1/4"', 1.5: '1 1/2"', 2: '2"', 3: '3"', 4: '4"' };

// Descarga máxima: ramales (tabla 710.1(2)) y colector con 2 % (tabla 710.1(1)); ventilación húmeda (912.3)
const RAMAL = [[2, 6], [3, 20], [4, 160]];
const COLECTOR = { 4: 216 };
const HUMEDA = [[1.5, 1], [2, 4], [2.5, 6], [3, 12], [4, 32]];
// Distancia máxima del sifón a su ventilación (tabla 909.1, 2 %)
export const SIFON = { 1.25: 1.52, 1.5: 1.83, 2: 2.44, 3: 3.66, 4: 4.88 };
export const PEND = 0.02;
export const TERRENO = -0.1;

// Nodos: [id, tipo, x, z, hacia qué nodo va (aguas arriba en agua, aguas abajo en drenaje), puntos intermedios]
const D = {
  casa: {
    dorm: 3, techo: 3.1, esc: 75, origen: [92, 36.5], cota: { ancho: 15.6, fondo: -1.75 },
    fria: [
      ['M', 'MED', -0.8, 16.6], ['V', 'VAL', -0.8, 15.4, 'M'],
      ['f1', 'y', -0.8, 13.2, 'V'], ['GR1', 'GR', -0.08, 13.2, 'f1'],
      ['f2', 'y', 0.9, -0.5, 'f1', [[-0.8, -0.5]]], ['LA', 'LA', 0.9, -0.08, 'f2'],
      ['f3', 'y', 2.3, -0.5, 'f2'], ['FR', 'FR', 2.4, 0.08, 'f3', [[2.4, -0.5]]],
      ['f4', 'y', 4.4, -0.5, 'f3'], ['GR2', 'GR', 4.4, -0.08, 'f4'],
      ['f5', 'y', 5.95, -0.5, 'f4'], ['CA', 'CA', 5.95, -0.08, 'f5'],
      ['f6', 'y', 7.1, 0.28, 'f5', [[7.1, -0.5]]], ['DU1', 'DU', 6.45, 0.12, 'f6', [[6.45, 0.28]]],
      ['f7', 'y', 7.1, 0.9, 'f6'], ['f8', 'y', 7.95, 0.9, 'f7'], ['LV1', 'LV', 7.95, 0.08, 'f8'], ['IN1', 'IN', 9.15, 0.08, 'f8', [[9.15, 0.9]]],
      ['f9', 'y', 7.35, 5.75, 'f7', [[7.1, 5.75]]], ['IN2', 'IN', 7.35, 5.58, 'f9'],
      ['f10', 'y', 8.6, 5.75, 'f9'], ['LV2', 'LV', 8.6, 5.58, 'f10'], ['DU2', 'DU', 9.95, 5.6, 'f10', [[9.95, 5.75]]],
    ],
    caliente: [
      ['CA', 'CA', 6.35, -0.08], ['c1', 'y', 6.35, -0.8, 'CA'], ['cF', 'FR', 2.2, 0.08, 'c1', [[2.2, -0.8]]],
      ['c2', 'y', 7.3, 0.5, 'c1', [[7.3, -0.8]]], ['cD1', 'DU', 6.25, 0.12, 'c2', [[6.25, 0.5]]],
      ['c3', 'y', 7.3, 1.15, 'c2'], ['cL1', 'LV', 7.75, 0.08, 'c3', [[7.75, 1.15]]],
      ['c4', 'y', 8.4, 6.0, 'c3', [[7.3, 6.0]]], ['cL2', 'LV', 8.4, 5.58, 'c4'], ['cD2', 'DU', 9.75, 5.6, 'c4', [[9.75, 6.0]]],
    ],
    negras: [
      ['LA', 'LA', 0.9, -0.08, 'CR1'], ['CR1', 'CR', 0.9, -1.7, 'CR2'],
      ['FR', 'FR', 2.3, 0.2, 'TG'], ['TG', 'TG', 2.3, -0.95, 'CR2'], ['CR2', 'CR', 2.3, -1.7, 'CR3'], ['CR3', 'CR', 11.2, -1.7, 'CR4'],
      ['LV1', 'LV', 7.85, 0.12, 'd1'], ['DU1', 'DU', 6.3, 1.05, 'd1'], ['d1', 'y', 7.85, 1.05, 'd2'], ['IN1', 'IN', 9.35, 0.5, 'd2'], ['d2', 'y', 9.35, 1.05, 'CR4'], ['CR4', 'CR', 11.2, 1.05, 'CR5'],
      ['LV2', 'LV', 8.5, 5.62, 'd3', [[8.5, 6.5]]], ['DU2', 'DU', 9.75, 6.5, 'd3'], ['d3', 'y', 9.1, 6.5, 'd4'], ['IN2', 'IN', 7.55, 6.0, 'd4', [[7.55, 7.1]]], ['d4', 'y', 9.1, 7.1, 'CR5'], ['CR5', 'CR', 11.2, 7.1, 'CR6'],
      ['CR6', 'CR', 11.2, 16.2, 'RED'], ['RED', 'RED', 11.2, 17.1],
    ],
    // [id, x, z, aparatos que ventila, dónde llega el sifón a la tubería ventilada]
    vent: [['V1', 2.3, 0.0, { FR: 'FR' }], ['V2', 7.85, 0.0, { LV1: 'LV1', DU1: 'd1', IN1: 'd2' }], ['V3', 8.5, 5.5, { LV2: 'LV2', DU2: 'd3', IN2: 'd4' }], ['V4', 0.9, 0.0, { LA: 'LA' }]],
  },
  apartamento: {
    dorm: 3, techo: 3.1, esc: 75, origen: [40, 38], cota: { ancho: -0.5, fondo: -2.0 },
    fria: [
      ['M', 'MED', 12.95, 12.6], ['V', 'VAL', 12.95, 11.6, 'M'], ['f0', 'y', 12.95, 10.7, 'V'], ['GR1', 'GR', 12.2, 10.38, 'f0', [[12.2, 10.7]]],
      ['f1', 'y', 12.95, 5.4, 'f0'], ['f2', 'y', 14.2, 5.4, 'f1'], ['LA', 'LA', 14.2, 5.82, 'f2'],
      ['f3', 'y', 15.8, 3.8, 'f2', [[14.2, 3.8]]], ['FR', 'FR', 15.8, 4.28, 'f3'], ['GR2', 'GR', 16.92, 3.0, 'f3', [[16.3, 3.8], [16.3, 3.0]]],
      ['f4', 'y', 9.0, 5.4, 'f1'], ['f4b', 'y', 9.0, 7.3, 'f4'], ['IN2', 'IN', 8.75, 7.08, 'f4b', [[8.75, 7.3]]], ['DU2', 'DU', 9.85, 7.12, 'f4b', [[9.85, 7.3]]],
      ['f4c', 'y', 7.95, 5.4, 'f4'], ['CA', 'CA', 7.95, 6.92, 'f4c'], ['f5', 'y', 7.95, 3.5, 'f4c'],
      ['f6', 'y', 4.35, 3.5, 'f5'], ['TI', 'TI', 4.35, 5.72, 'f6'], ['f7', 'y', 3.65, 3.5, 'f6'], ['IN1', 'IN', 3.65, 3.98, 'f7'], ['LV1', 'LV', 3.15, 3.98, 'f7', [[3.15, 3.5]]],
      ['LV2', 'LV', 8.32, 7.08, 'f4b', [[8.32, 7.3]]],
    ],
    caliente: [
      ['CA', 'CA', 8.35, 6.92], ['c1', 'y', 8.35, 6.4, 'CA'], ['c2', 'y', 8.55, 7.5, 'c1', [[8.55, 6.4]]], ['cL2', 'LV', 8.08, 7.08, 'c2', [[8.08, 7.5]]], ['cD2', 'DU', 9.62, 7.12, 'c2', [[9.62, 7.5]]],
      ['c3', 'y', 8.35, 5.05, 'c1'], ['cF', 'FR', 15.58, 4.28, 'c3', [[14.0, 5.05], [14.0, 3.45], [15.58, 3.45]]],
      ['c4', 'y', 4.55, 3.15, 'c3', [[8.35, 3.15]]], ['cT', 'TI', 4.55, 5.72, 'c4'], ['cL1', 'LV', 2.92, 3.98, 'c4', [[2.92, 3.15]]],
    ],
    negras: [
      ['FR', 'FR', 15.68, 4.4, 'TG'], ['TG', 'TG', 15.68, 2.9, 'CR1'], ['CR1', 'CR', 15.68, 1.9, 'CR2'],
      ['LA', 'LA', 14.35, 5.82, 'CR2'], ['CR2', 'CR', 14.35, 1.9, 'CR3'],
      ['LV2', 'LV', 8.2, 7.12, 'd1', [[8.2, 7.95]]], ['DU2', 'DU', 9.71, 7.95, 'd1'], ['d1', 'y', 8.9, 7.95, 'd2'], ['IN2', 'IN', 8.9, 7.5, 'd2'], ['d2', 'y', 8.9, 7.35, 'CR3'], ['CR3', 'CR', 8.9, 1.9, 'CR4'],
      ['LV1', 'LV', 3.05, 4.02, 'd3', [[3.05, 4.95]]], ['TI', 'TI', 4.45, 4.95, 'd3'], ['d3', 'y', 3.82, 4.95, 'd4'], ['IN1', 'IN', 3.82, 4.4, 'd4'], ['d4', 'y', 3.82, 4.25, 'CR4'], ['CR4', 'CR', 3.82, 1.9, 'CR5'],
      ['CR5', 'CR', -1.2, 1.9, 'CR6'], ['CR6', 'CR', -1.2, 12.0, 'RED'], ['RED', 'RED', -1.2, 13.0],
    ],
    vent: [['V1', 15.68, 4.2, { FR: 'FR' }], ['V2', 14.35, 5.9, { LA: 'LA' }], ['V3', 8.2, 7.0, { LV2: 'LV2', DU2: 'd1', IN2: 'd2' }], ['V4', 3.05, 3.9, { LV1: 'LV1', TI: 'd3', IN1: 'd4' }]],
  },
  // Vivienda típica: el lote no tiene pasillo lateral, así que el colector cruza bajo la zona social
  sanjuan: {
    dorm: 2, techo: 4.1, esc: 50, origen: [100, 36], cota: { ancho: 10.42, fondo: -0.75 },
    fria: [
      ['M', 'MED', 0.45, 11.25], ['V', 'VAL', 0.45, 10.85, 'M'], ['f0', 'y', 0.45, 10.35, 'V'], ['GR1', 'GR', 1.2, 10.08, 'f0', [[1.2, 10.35]]],
      ['f1', 'y', 0.3, 5.75, 'f0', [[0.3, 10.35]]], ['DU', 'DU', 0.45, 5.88, 'f1', [[0.45, 5.75]]], ['f2', 'y', 1.05, 5.75, 'f1'], ['CA', 'CA', 1.05, 5.92, 'f2'],
      ['f3', 'y', 1.6, 5.75, 'f2'], ['IN', 'IN', 1.6, 5.92, 'f3'], ['f4', 'y', 2.32, 5.75, 'f3'], ['LV', 'LV', 2.32, 5.92, 'f4'],
      ['f5', 'y', 2.95, 3.0, 'f4', [[2.95, 5.75]]], ['FR', 'FR', 6.48, 2.55, 'f5', [[6.3, 3.0], [6.3, 2.55]]],
      ['f6', 'y', 2.95, -0.3, 'f5'], ['GR2', 'GR', 2.95, -0.08, 'f6'], ['LA', 'LA', 0.25, -0.08, 'f6', [[0.25, -0.3]]],
    ],
    caliente: [
      ['CA', 'CA', 1.25, 5.92], ['c1', 'y', 1.25, 5.6, 'CA'], ['cD', 'DU', 0.65, 5.88, 'c1', [[0.65, 5.6]]], ['c2', 'y', 2.52, 5.6, 'c1'], ['cL', 'LV', 2.52, 5.92, 'c2'],
      ['cF', 'FR', 6.48, 2.33, 'c2', [[2.8, 5.6], [2.8, 2.8], [6.1, 2.8], [6.1, 2.33]]],
    ],
    negras: [
      ['LA', 'LA', 0.35, -0.12, 'CR1', [[0.35, -0.65]]], ['FR', 'FR', 6.35, 2.45, 'TG', [[6.2, 2.45]]], ['TG', 'TG', 6.2, -0.65, 'CR1'], ['CR1', 'CR', 5.4, -0.65, 'd3'],
      ['LV', 'LV', 2.42, 5.88, 'd1', [[2.42, 5.4]]], ['IN', 'IN', 1.42, 5.5, 'd1'], ['d1', 'y', 1.42, 5.4, 'd2'], ['DU', 'DU', 0.56, 5.05, 'd2'], ['d2', 'y', 1.42, 5.05, 'TR1'], ['TR1', 'TR', 1.42, 4.5, 'd3'],
      ['d3', 'y', 5.4, 4.5, 'CR2'], ['CR2', 'CR', 5.4, 11.1, 'RED'], ['RED', 'RED', 5.4, 11.65],
    ],
    vent: [['V1', 6.56, 2.45, { FR: 'FR' }], ['V2', 2.42, 6.0, { LV: 'LV', IN: 'd1', DU: 'd2' }], ['V3', 0.35, 0.0, { LA: 'LA' }]],
  },
};

const largo = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
/** Arma el árbol: cada tramo une un nodo con el que le sigue */
function arbol(list) {
  const por = {};
  for (const [id, t, x, z, a, via = []] of list) por[id] = { id, t, x, z, a, via, hijos: [] };
  for (const n of Object.values(por)) if (n.a) {
    if (!por[n.a]) throw Error(`${n.id} apunta a ${n.a}, que no existe`);
    por[n.a].hijos.push(n);
    n.pts = [[n.x, n.z], ...(Array.isArray(n.via) ? [...n.via] : []), [por[n.a].x, por[n.a].z]];
  }
  return por;
}
const bajo = (n) => [n, ...n.hijos.flatMap(bajo)];

function calcula(id) {
  const d = D[id];
  const e = electrico(id);
  // ---------- agua ----------
  // En agua los puntos intermedios se escriben desde el origen hacia el aparato
  const inv = (l) => l.map(([a, b, x, z, p, via]) => [a, b, x, z, p, via && [...via].reverse()]);
  const fria = arbol(inv(d.fria));
  const caliente = arbol(inv(d.caliente));
  const clave = (k) => k.replace(/^c([A-Z])/, '$1');
  const par = (n) => { const c = clave(n.id); return fria[c] ? c : Object.keys(fria).find((k) => fria[k].t === n.t && k[0] === c[0] && k.at(-1) === (/\d/.test(c) ? c.at(-1) : k.at(-1))); };
  const calientes = Object.values(caliente).filter((n) => APARATOS[n.t] && n.t !== 'CA');
  for (const n of calientes) n.par = par(n);
  const tramos = [];
  const consumo = (C, H) => {
    const ids = new Set([...C, ...H]);
    let u = 0;
    for (const k of ids) { const [f, c, t] = APARATOS[fria[k].t].uc; u += C.has(k) && H.has(k) ? t : C.has(k) ? f : c; }
    const llaves = [...ids].filter((k) => fria[k].t !== 'GR');
    // Un solo aparato: su caudal; varios: caudal probable. Se suma un grifo de manguera en uso
    const base = llaves.length === 1 ? APARATOS[fria[llaves[0]].t].q : llaves.length ? Math.max(gpmDe(u), ...llaves.map((k) => APARATOS[fria[k].t].q)) : 0;
    return { u, q: (base + (ids.size > llaves.length ? APARATOS.GR.q : 0)) * LPS };
  };
  const mide = (red, tabla, mat) => {
    for (const n of Object.values(red)) {
      if (!n.a) continue;
      const ab = bajo(n);
      const H = new Set(red === caliente || ab.some((k) => k.t === 'CA') ? (red === caliente ? ab.filter((k) => k.par).map((k) => k.par) : calientes.map((k) => k.par)) : []);
      const C = new Set(red === caliente ? [] : ab.filter((k) => APARATOS[k.t] && k.t !== 'CA').map((k) => k.id));
      Object.assign(n, consumo(C, H));
      const A = (di) => (Math.PI * (di / 1000) ** 2) / 4;
      const [dn, di] = tabla.find(([, k]) => n.q / 1000 / A(k) <= VMAX) ?? tabla.at(-1);
      const sube = APARATOS[n.t] && n.t !== 'y' ? APARATOS[n.t].h + 0.3 : 0;
      n.L = largo(n.pts) + sube;
      Object.assign(n, { dn, di, mat, v: n.q / 1000 / A(di) });
      n.hf = 1.25 * n.L * 10.67 * (n.q / 1000) ** 1.852 / (150 ** 1.852 * (di / 1000) ** 4.87); // Hazen-Williams, 25 % más por accesorios
      tramos.push(n);
    }
  };
  mide(fria, PVC, 'PVC');
  mide(caliente, CPVC, 'CPVC');
  // El diámetro nunca crece hacia el aparato
  const hf = (n) => (n.a ? n.hf + hf(n.red[n.a]) : 0);
  for (const [red, l] of [[fria, Object.values(fria)], [caliente, Object.values(caliente)]]) for (const n of l) n.red = red;
  const servicio = Object.values(fria).find((n) => n.t === 'VAL');
  const medidor = 7.73 * (servicio.q / LPS / 30) ** 2; // medidor de 3/4": 11 psi a 30 gpm
  const residual = { DU: 14.1, TI: 14.1, IN: 14.1, FR: 5.6, LV: 5.6, LA: 5.6, GR: 5.6 };
  const alto = (t) => (t === 'DU' ? 2.1 : APARATOS[t].h);
  const rutas = [
    ...Object.values(fria).filter((n) => APARATOS[n.t] && n.t !== 'CA').map((n) => ({ n, agua: 'fría', f: hf(n), cal: 0 })),
    ...calientes.map((n) => ({ n, agua: 'caliente', f: hf(n) + hf(fria.CA), cal: id === 'sanjuan' ? 5 : 2 })),
  ].map((r) => ({ ...r, res: residual[r.n.t], h: alto(r.n.t) + 0.3, H: residual[r.n.t] + alto(r.n.t) + 0.3 + r.f + r.cal + medidor }));
  const critica = rutas.reduce((a, b) => (b.H > a.H ? b : a));
  const personas = d.dorm * 2;
  const diario = personas * 150;

  // ---------- aguas negras ----------
  const negras = arbol(d.negras);
  const desague = [];
  for (const n of Object.values(negras)) {
    const ab = bajo(n);
    n.ud = ab.reduce((s, k) => s + (APARATOS[k.t]?.ud ?? 0), 0);
    n.exterior = ab.some((k) => k.t === 'CR');
  }
  for (const n of Object.values(negras)) if (n.a) {
    const ab = bajo(n);
    const min = Math.max(2, ...ab.map((k) => (k.t === 'IN' ? 4 : 2)), n.exterior ? 4 : 0);
    n.dn = RAMAL.find(([k, u]) => k >= min && u >= n.ud)[0];
    n.max = n.exterior ? COLECTOR[n.dn] : RAMAL.find(([k]) => k === n.dn)[1];
    n.L = largo(n.pts);
    desague.push(n);
  }
  // Cota de fondo del tubo: el punto más bajo que llega, menos la pendiente
  const cota = (n) => (n.y ??= n.hijos.length ? Math.min(...n.hijos.map((k) => cota(k) - k.L * PEND)) - (n.t === 'CR' ? 0.02 : n.t === 'TG' ? 0.05 : 0) : n.t === 'LA' || n.t === 'FR' ? -0.5 : n.t === 'IN' ? -0.35 : -0.3); // afuera, 0.30 m de tierra sobre el tubo
  for (const n of Object.values(negras)) cota(n);
  const ventila = d.vent.map(([k, x, z, ap]) => {
    const sirve = Object.entries(ap).map(([f, con]) => {
      const n = negras[f];
      const dist = f === con ? 0 : largo(n.pts);
      return { n, con, dist, max: n.t === 'IN' ? null : SIFON[APARATOS[n.t].sifon] };
    });
    // Tramo húmedo: del ramal ventilado hasta el último aparato
    const humedo = [];
    if (sirve.length > 1) { let n = negras[sirve[0].n.id]; const fin = sirve.map((s) => s.con); let t = n; while (t && fin.some((q) => q !== t.id && bajoDe(negras, q, t.id))) { humedo.push({ id: t.id, dn: t.dn, ud: t.ud, max: HUMEDA.filter(([q]) => q <= t.dn).at(-1)[1] }); t = negras[t.a]; } }
    return { id: k, x, z, dn: 2, sirve, humedo };
  });
  const cajas = Object.values(negras).filter((n) => n.t === 'CR' || n.t === 'TG' || n.t === 'TR').map((n) => ({ ...n, hondo: TERRENO - n.y }));
  // Separación entre la acometida de agua y el colector exterior (603.2)
  const ptsDe = (n) => { const o = []; for (let i = 1; i < n.pts.length; i++) for (let k = 0; k <= 40; k++) o.push([n.pts[i - 1][0] + ((n.pts[i][0] - n.pts[i - 1][0]) * k) / 40, n.pts[i - 1][1] + ((n.pts[i][1] - n.pts[i - 1][1]) * k) / 40]); return o; };
  const acometida = ptsDe(servicio);
  const separa = Math.min(...desague.filter((n) => n.exterior).flatMap(ptsDe).map((p) => Math.min(...acometida.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])))));
  const metros = {};
  for (const n of tramos) { const k = `${n.mat} ${PULG[n.dn]}`; metros[k] = (metros[k] ?? 0) + n.L; }
  for (const n of desague) { const k = `PVC sanitario ${PULG[n.dn]}`; metros[k] = (metros[k] ?? 0) + n.L; }
  metros['PVC ventilación 2"'] = ventila.length * (d.techo + 0.5);
  return {
    ...e, ...d, id, fria, caliente, tramos, servicio, critica, rutas, medidor, personas, diario, negras, desague, ventila, cajas, separa, metros,
    // El lavamanos y la ducha llevan dos salidas; los grifos miran hacia afuera
    grifos: Object.values(fria).filter((n) => n.t === 'GR').map((n) => { const p = n.pts[1]; const [dx, dz] = [p[0] - n.x, p[1] - n.z]; return { x: n.x, z: n.z, n: Math.abs(dx) > Math.abs(dz) ? N[dx > 0 ? 'e' : 'w'] : N[dz > 0 ? 's' : 'n'] }; }),
  };
}
/** ¿El nodo q está más abajo (en el sentido del flujo) que t? */
function bajoDe(red, q, t) {
  for (let n = red[t]; n?.a; n = red[n.a]) if (n.a === q) return true;
  return false;
}

const hechos = {};
export const sanitario = (id) => (hechos[id] ??= calcula(id));
