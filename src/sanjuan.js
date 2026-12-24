import * as THREE from 'three';
import { piscina } from './agua.js';
import { auto } from './auto.js';
import { electrico } from './electrico.js';
import { createKit } from './kit.js';
import { MUROS, PUERTAS, SPOTS, X, Z } from './plano-sanjuan.js';
import { sanitario } from './sanitario.js';
import { heliconia, potos } from './tropical.js';

// Diseño 3: dúplex San Juan, dos viviendas en espejo con piscina. Metros; x: izquierda → derecha, z: patio → calle.
const PI = Math.PI;
const TE = -3.95; // borde de la terraza
const FO = -7.25; // muro del fondo
const alto = (x) => 2.72 + 0.17 * Math.min(x, 2 * X - x);
export const POOL = [X - 3, X + 3, -6.95, TE];

export function buildSanJuan(assets) {
  const kit = createKit(assets, { telas: { sofaSJ: 2, camaSJ: 2, literaSJ: 1 }, alto, zocalo: false, tablas: true });
  const { M, T, std, rand, piece, put, box, soft, cyl, block, puff, curtain, rod, ground, wall, floor, leaf, openDoor, front, girado, espejo, refleja, along, focos } = kit;
  const { tex } = assets;
  const h = T / 2;

  // ---------- materiales propios ----------
  Object.assign(M, {
    wall: std({ ...tex.bloque, normalScale: new THREE.Vector2(0.9, 0.9), color: new THREE.Color(1.42, 1.4, 1.36), roughness: 0.94 }),
    vaciado: std({ map: tex.cemento.map, normalMap: tex.plaster.normalMap, normalScale: new THREE.Vector2(0.3, 0.3), color: new THREE.Color(1.5, 1.47, 1.42), roughness: 0.9 }), // columnas y vigas
    cemento: std({ map: tex.cemento.map, color: new THREE.Color(1.25, 1.2, 1.14), roughness: 0.5 }), // desayunador, lavamanos, ducha
    pulido: std({ ...tex.cemento, color: new THREE.Color(1.25, 1.18, 1.08), roughness: 0.62 }),
    adoquin: std({ ...tex.adoquin, color: '#ded6cc', roughness: 0.92 }),
    teca: std({ map: tex.walnut.map, color: new THREE.Color(1.5, 1.42, 1.08), roughness: 0.46 }),
    listones: std({ map: tex.walnut.map, color: new THREE.Color(1.75, 1.42, 0.98), roughness: 0.6 }),
    yute: std({ ...tex.rug, color: '#d2b186', roughness: 1 }),
    mimbre: std({ ...tex.linen, color: '#bd8c4e', roughness: 0.85 }),
    olivo: std({ ...tex.linen, color: '#6f7640', roughness: 0.96 }),
    manta: std({ ...tex.linen, color: '#847c72', roughness: 1 }),
    estructura: std({ color: '#1b1c1e', roughness: 0.5, metalness: 0.3 }),
    chapaAbajo: std({ color: '#8b8478', roughness: 0.55, metalness: 0.35, side: THREE.BackSide }),
    chapaArriba: std({ color: '#2f3336', roughness: 0.55, metalness: 0.4 }),
    raya: std({ color: '#e9e6dd', roughness: 0.8 }),
    pintura: std({ color: '#e2e3e3', roughness: 0.2, metalness: 0.15 }),
    pintura2: std({ color: '#4a4f55', roughness: 0.2, metalness: 0.45 }),
    caucho: std({ color: '#0d0f12', roughness: 0.15, metalness: 0.2 }),
    hoja: std({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.75, 0.85) }),
    vidrioLuz: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.8) }),
  });
  M.walnutDoor = M.teca;
  M.chapaArriba.userData.sinLuz = true;
  for (const m of [M.teca, M.listones, M.wall]) m.userData.grain = true;

  // Barra recta entre dos puntos del plano x-y
  const barra = (mat, x0, y0, x1, y1, z, t, d = t) =>
    put(new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), t, d), mat, (x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0));
  const foco = (x, y, z, o) => focos.push({ ...kit.punto(x, z), y, ...o });

  // ---------- piezas repetidas ----------
  // Lámpara de mimbre: pantalla encendida detrás de un tejido
  function mimbre(x, y, z, r, a, luz) {
    cyl(M.teca, x, y, z, r * 0.8, r * 0.8, 0.02, 28);
    cyl(M[`shade${luz}`], x, y + 0.02, z, r * 0.86, r * 0.86, a - 0.03, 28);
    const n = Math.round(a / 0.035);
    for (let i = 0; i <= n; i++) put(new THREE.TorusGeometry(r * (0.97 + 0.05 * Math.sin((i / n) * PI)), 0.006, 5, 32).rotateX(PI / 2), M.mimbre, x, y + 0.01 + (i / n) * (a - 0.02), z);
    for (let i = 0; i < 26; i++) {
      const g = (i / 26) * PI * 2;
      cyl(M.mimbre, x + Math.cos(g) * r * 0.98, y, z + Math.sin(g) * r * 0.98, 0.004, 0.004, a, 5);
    }
  }
  function canasta(x, y, z, r, a) {
    const n = Math.max(3, Math.round(a / 0.022));
    for (let i = 0; i < n; i++) put(new THREE.TorusGeometry(r * (0.9 + 0.1 * Math.sin((i / n) * PI)), 0.013, 6, 30).rotateX(PI / 2), M.mimbre, x, y + 0.013 + (i / n) * a, z);
    cyl(M.mimbre, x, y, z, r * 0.88, r * 0.86, a * 0.8, 28);
  }
  function macetero(x, z, w, a, s, o) {
    piece('macetero', () => {
      soft(M.vaciado, x, 0, z, w, a, w, 0.012);
      box(M.soil, x, a, z, w - 0.08, 0.012, w - 0.08);
      heliconia(put, M.hoja, x, a, z, s, rand, o);
    });
    ground(x, z, w, w);
    block(x, z, w, w);
  }
  function florero(x, y, z, s = 0.52) {
    piece('florero', () => {
      put(new THREE.LatheGeometry([[0.001, 0.004], [0.05, 0.004], [0.056, 0.02], [0.058, 0.11], [0.04, 0.15], [0.046, 0.18]].map(([r, q]) => new THREE.Vector2(r, q)), 36), M.vaseGlass, x, y, z);
      put(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 30), M.water, x, y + 0.05, z);
      heliconia(put, M.hoja, x, y + 0.03, z, s, rand, { hojas: 9, flores: 4 });
    }, { whole: true });
  }
  const frasco = (x, y, z, r, a, mat) => {
    cyl(mat, x, y, z, r, r, a, 16);
    cyl(M.teca, x, y + a, z, r * 0.94, r * 0.94, 0.018, 16);
  };
  const aplique = (x, z, n) => {
    // Aplique cilíndrico: alumbra el muro hacia arriba y hacia abajo
    cyl(M.black, x, 1.86, z + n * 0.075, 0.045, 0.045, 0.2, 20);
    box(M.black, x, 1.93, z + n * 0.02, 0.05, 0.06, 0.04);
    for (const s of [-1, 1]) {
      put(new THREE.CircleGeometry(0.036, 18).rotateX((s * -PI) / 2), M.vidrioLuz, x, s > 0 ? 2.062 : 1.858, z + n * 0.075);
      foco(x, s > 0 ? 2.02 : 1.9, z + n * 0.09, { dir: s, dentro: 0.93, fuera: 0.7, k: 1.1 });
    }
  };
  function silla(x, z, ry) {
    girado(x, z, ry, () => piece('silla', () => {
      soft(M.mimbre, 0, 0.42, 0, 0.42, 0.04, 0.42, 0.015);
      for (const a of [-0.19, 0.19]) {
        box(M.teca, a, 0, 0.19, 0.036, 0.44, 0.036);
        box(M.teca, a, 0, -0.2, 0.036, 0.86, 0.036);
        box(M.teca, a, 0.38, 0, 0.026, 0.045, 0.38);
      }
      for (const y of [0.6, 0.74]) box(M.teca, 0, y, -0.205, 0.38, 0.085, 0.022);
      for (const b of [-0.19, 0.19]) box(M.teca, 0, 0.38, b, 0.38, 0.045, 0.026);
    }));
  }

  function vivienda(b) {
    const L = b * 2; // cada vivienda tiene sus dos lámparas

    // ---------- muros, columnas y vigas ----------
    for (const m of b ? MUROS.slice(0, -1) : MUROS) wall(...m);
    for (const [dir, at, a, c, y] of [['x', 0, -h, X, 2.34], ['x', Z, -h, X, 2.34], ['z', 0, TE, Z, 2.34], ['z', 3.16, 0, Z, 2.34], ['x', 4.1, 0, 3.16, 2.34], ['x', 6, 0, 3.16, 2.34]]) along(dir, at, M.vaciado, (a + c) / 2, y, c - a, 0.19, T + 0.03);
    for (const z of [0, 3.45, 6.05, Z]) box(M.vaciado, X - 0.03, 0, z, T + 0.03, alto(X), 0.22);
    for (const [x, z] of [[0, 0], [0, 4.1], [0, 6], [0, Z], [3.16, 0], [3.16, 4.1], [3.16, 6], [3.16, Z]]) box(M.vaciado, x, 0, z, T + 0.034, alto(x), T + 0.034);
    // Antepecho sobre el techo, patio y terraza
    box(M.wall, 0, alto(0), (TE + Z) / 2 + 0.05, T, 0.5, Z - TE + 0.1);
    box(M.vaciado, 0, alto(0) + 0.5, (TE + Z) / 2 + 0.05, T + 0.05, 0.05, Z - TE + 0.14);
    const tapia = (dir, at, a, c, top) => {
      const m = (a + c) / 2;
      along(dir, at, M.wall, m, -0.13, c - a, top + 0.13, T);
      along(dir, at, M.vaciado, m, top, c - a + 0.02, 0.05, T + 0.05);
      dir === 'x' ? block(m, at, c - a, T) : block(at, m, T, c - a);
    };
    along('z', 0, M.wall, TE / 2 - h, -0.13, -TE - T, alto(0) + 0.13, T);
    block(0, TE / 2, T, -TE);
    box(M.vaciado, 0, 0, TE + 0.13, 0.24, alto(0), 0.24);
    tapia('z', 0, FO, TE, 1.95);
    tapia('x', FO, 0, X, 1.95);

    // ---------- pisos y cielo ----------
    floor(M.pulido, 0, X, 0, Z);
    floor(M.pulido, 0, X, TE, 0);
    box(M.vaciado, X / 2, -0.14, (TE + Z) / 2, X, 0.13, Z - TE + 0.3);
    const [k0, k1, q0, q1] = [0.24, 1.02, 4.42, 5.68]; // tragaluz de la ducha
    kit.ceil([[0, 3.16, 0, 4.1], [3.16, X, 0, Z], [0, 3.16, 6, Z], [0, k0, 4.1, 6], [k1, 3.16, 4.1, 6], [k0, k1, 4.1, q0], [k0, k1, q1, 6]]);
    for (const x of [k0 - 0.015, k1 + 0.015]) box(M.trim, x, alto(x) - 0.01, (q0 + q1) / 2, 0.03, 0.32, q1 - q0 + 0.06);
    for (const z of [q0 - 0.015, q1 + 0.015]) barra(M.trim, k0, alto(k0) + 0.13, k1, alto(k1) + 0.13, z, 0.32, 0.03);
    for (let i = 0; i < 5; i++) barra(M.black, k0, alto(k0) + 0.3, k1, alto(k1) + 0.3, q0 + ((i + 0.5) / 5) * (q1 - q0), 0.03);
    kit.spots(SPOTS);

    // ---------- techo de lámina y cerchas ----------
    const chapa = (x0, x1, z0, z1) => {
      for (const mat of [M.chapaArriba, M.chapaAbajo]) {
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, Math.round((z1 - z0) / 0.045)).rotateX(-PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, alto(p.getX(i)) + 0.3 + 0.022 * Math.max(-0.4, Math.cos(p.getZ(i) * 30)));
        g.computeVertexNormals();
        put(g, mat, 0, 0, 0);
      }
    };
    const [r0, r1, z0, z1] = [h, X - h, TE + 0.05, Z + 0.42];
    for (const r of [[r0, k0, z0, z1], [k0, k1, z0, q0], [k0, k1, q1, z1], [k1, r1, z0, z1]]) chapa(...r);
    for (const z of [z0, z1]) barra(M.estructura, r0, alto(r0) + 0.27, r1, alto(r1) + 0.27, z, 0.12, 0.05);
    for (let x = 0.35; x < X; x += 0.97) box(M.estructura, x, alto(x) + 0.19, TE / 2, 0.045, 0.085, -TE);
    for (const z of [TE + 0.3, TE + 2.1]) {
      barra(M.estructura, r0, alto(r0) + 0.14, r1, alto(r1) + 0.14, z, 0.08);
      box(M.estructura, X / 2, 2.52, z, r1 - r0, 0.09, 0.08);
      let px = 0.7;
      for (let i = 0; i < 6; i++) {
        const nx = px + 0.98;
        box(M.estructura, px, 2.6, z, 0.05, alto(px) - 2.5, 0.05);
        if (i % 2) barra(M.estructura, px, 2.58, nx, alto(nx) + 0.12, z, 0.045);
        else barra(M.estructura, px, alto(px) + 0.12, nx, 2.58, z, 0.045);
        px = nx;
      }
    }
    // Listones de madera en los frontones, a la terraza y a la calle
    for (const [z, s] of [[-h, -1], [Z + h, 1]]) for (let x = 0.14; x < X - 0.1; x += 0.088) box(M.listones, x, 2.56, z + s * 0.02, 0.062, alto(x) - 2.34, 0.035);

    // ---------- puertas ----------
    for (const d of PUERTAS) openDoor(...d);
    aplique(3.06, -h - 0.012, -1);
    for (const x of [0.4, 2.58, 5.21]) aplique(x, Z + h + 0.012, 1);

    // ---------- cocina ----------
    piece('refrigerador', () => {
      box(M.steel, 6.14, 0.03, 0.47, 0.66, 1.8, 0.68);
      box(M.black, 5.806, 0.7, 0.47, 0.008, 0.012, 0.66);
      for (const [y, l] of [[0.95, 0.6], [0.36, 0.28]]) box(M.steel, 5.78, y, 0.75, 0.03, l, 0.02);
    });
    block(6.14, 0.47, 0.68, 0.7);
    piece('cocina', () => {
      box(M.black, 6.2, 0, 1.98, 0.5, 0.1, 2.24);
      box(M.teca, 6.2, 0.1, 1.98, 0.56, 0.78, 2.24);
      for (let i = 0; i < 3; i++) {
        box(M.teca, 5.91, 0.11, 1.235 + i * 0.745, 0.02, 0.76, 0.733);
        box(M.black, 5.905, 0.845, 1.235 + i * 0.745, 0.02, 0.012, 0.5);
      }
      box(M.cemento, 6.17, 0.88, 1.98, 0.62, 0.05, 2.26);
      box(M.steel, 6.2, 0.931, 2.45, 0.42, 0.006, 0.6);
      box(M.black, 6.2, 0.933, 2.45, 0.34, 0.006, 0.52);
      cyl(M.steel, 6.41, 0.93, 2.45, 0.016, 0.016, 0.34, 10);
      put(new THREE.TorusGeometry(0.075, 0.013, 8, 16, PI), M.steel, 6.335, 1.27, 2.45);
      cyl(M.soil, 6.38, 0.93, 2.86, 0.03, 0.03, 0.15, 16);
      soft(M.teca, 6.44, 0.93, 1.0, 0.025, 0.36, 0.24, 0.01);
      soft(M.listones, 6.41, 0.93, 1.08, 0.022, 0.28, 0.2, 0.01);
    });
    block(6.18, 1.98, 0.62, 2.26);
    piece('estufa', () => {
      box(M.black, 6.17, 0.931, 1.5, 0.46, 0.014, 0.62);
      for (const dz of [-0.17, 0.17]) for (const dx of [-0.11, 0.11]) {
        put(new THREE.TorusGeometry(0.07, 0.009, 6, 20).rotateX(PI / 2), M.black, 6.17 + dx, 0.965, 1.5 + dz);
        cyl(M.steel, 6.17 + dx, 0.945, 1.5 + dz, 0.03, 0.03, 0.012, 14);
      }
      for (let i = 0; i < 4; i++) cyl(M.steel, 5.965, 0.945, 1.3 + i * 0.13, 0.016, 0.016, 0.02, 12);
    });
    piece('repisa', () => {
      box(M.teca, 6.35, 1.72, 2.05, 0.26, 0.045, 2);
      box(M.led, 6.44, 1.705, 2.05, 0.02, 0.012, 1.9);
      for (let i = 0; i < 4; i++) frasco(6.36, 1.765, 1.2 + i * 0.13, 0.045, 0.12 + 0.03 * (i % 2), [M.linen, M.mimbre, M.soil, M.linen][i]);
      canasta(6.35, 1.765, 1.92, 0.1, 0.14);
      cyl(M.ceramic, 6.34, 1.765, 2.72, 0.085, 0.065, 0.13, 24);
      potos(put, M.hoja, 6.34, 1.88, 2.72, rand, { hacia: PI, largo: 0.62, guias: 11 });
    });
    for (const z of [1.3, 2.05, 2.8]) foco(6.34, 1.69, z, { dentro: 0.8, fuera: 0.05, k: 0.42 });

    // ---------- desayunador ----------
    piece('desayunador', () => {
      box(M.cemento, 5.72, 0.93, 3.42, 1.5, 0.075, 0.66);
      box(M.cemento, 5.01, 0, 3.42, 0.08, 0.93, 0.66);
      box(M.cemento, 5.76, 0, 3.2, 1.42, 0.93, 0.1);
      canasta(5.5, 1.005, 3.4, 0.14, 0.05);
      for (let i = 0; i < 6; i++) put(new THREE.SphereGeometry(0.042, 14, 10), M.stem, 5.5 + Math.cos(i * 1.26) * 0.06 * (i ? 1 : 0), 1.09 + (i ? 0 : 0.03), 3.4 + Math.sin(i * 1.26) * 0.06 * (i ? 1 : 0));
    });
    block(5.73, 3.42, 1.52, 0.66);
    ground(5.73, 3.42, 1.5, 0.6);
    for (const x of [5.3, 5.76, 6.22]) {
      piece('taburete', () => {
        cyl(M.teca, x, 0.66, 3.9, 0.165, 0.16, 0.045, 32);
        for (const a of [-1, 1]) for (const c of [-1, 1]) put(new THREE.CylinderGeometry(0.017, 0.02, 0.67, 10), M.teca, x + a * 0.125, 0.33, 3.9 + c * 0.125, 0, c * -0.07, a * 0.07);
        for (const a of [-1, 1]) {
          box(M.teca, x, 0.24, 3.9 + a * 0.135, 0.25, 0.026, 0.02);
          box(M.teca, x + a * 0.135, 0.3, 3.9, 0.02, 0.026, 0.25);
        }
      });
      ground(x, 3.9, 0.34, 0.34);
      block(x, 3.9, 0.3, 0.3);
    }

    // ---------- comedor ----------
    const [cx, cz] = [5.0, 5.35];
    piece('mesa-comedor', () => {
      soft(M.teca, cx, 0.72, cz, 0.84, 0.045, 1.12, 0.01);
      box(M.teca, cx, 0.64, cz, 0.72, 0.08, 1);
      for (const a of [-1, 1]) for (const c of [-1, 1]) box(M.teca, cx + a * 0.36, 0, cz + c * 0.5, 0.07, 0.72, 0.07);
      cyl(M.yute, cx, 0.765, cz, 0.19, 0.19, 0.008, 36);
    });
    florero(cx, 0.773, cz);
    for (const s of [-1, 1]) for (const dz of [-0.27, 0.27]) silla(cx + s * 0.53, cz + dz, (s * PI) / 2 + PI);
    ground(cx, cz, 1.5, 1.2);
    block(cx, cz, 1.5, 1.12);

    // ---------- sala ----------
    piece('alfombra-sala', () => box(M.yute, 4.9, 0, 7.65, 1.75, 0.016, 2.5));
    girado(6.0, 7.62, -PI / 2, () => {
      // Sofá con base de madera, mirando al televisor
      const w = 2.05;
      piece('sofa', () => {
        soft(M.teca, 0, 0.13, 0, w, 0.07, 0.86, 0.02);
        soft(M.sofaSJ, 0, 0.2, 0, w, 0.2, 0.86, 0.05);
        soft(M.sofaSJ, 0, 0.24, -0.34, w, 0.58, 0.18, 0.07);
        for (const e of [-1, 1]) soft(M.sofaSJ, e * (w / 2 - 0.09), 0.18, 0, 0.18, 0.44, 0.86, 0.06);
        for (let i = 0; i < 3; i++) {
          const a = -0.565 + i * 0.565;
          puff(M.sofaSJClaro, a, 0.36, 0.07, 0.56, 0.18, 0.7);
          puff(M.sofaSJClaro, a, 0.48, -0.19, 0.55, 0.42, 0.22, 0, -0.16);
        }
        puff(M.olivo, -0.72, 0.54, -0.03, 0.44, 0.42, 0.17, 0.25, -0.3);
        puff(M.linen, -0.36, 0.53, 0.04, 0.4, 0.38, 0.15, 0.1, -0.32);
        puff(M.olivo, 0.72, 0.54, -0.03, 0.44, 0.42, 0.17, -0.25, -0.3);
        for (const a of [-1, 1]) for (const c of [-1, 1]) box(M.teca, a * (w / 2 - 0.1), 0, c * 0.34, 0.05, 0.14, 0.05);
      });
      ground(0, 0, w, 0.9, 0.022);
      block(0, 0, w, 0.92);
    });
    piece('mesa-centro', () => {
      soft(M.teca, 4.78, 0.36, 7.62, 0.58, 0.05, 1.08, 0.01);
      box(M.teca, 4.78, 0.12, 7.62, 0.46, 0.025, 0.94);
      for (const a of [-0.24, 0.24]) for (const c of [-0.49, 0.49]) box(M.teca, 4.78 + a, 0.016, 7.62 + c, 0.065, 0.35, 0.065);
      canasta(4.78, 0.145, 7.6, 0.17, 0.13);
      canasta(4.78, 0.41, 7.6, 0.17, 0.03);
      cyl(M.vaciado, 4.78, 0.42, 7.6, 0.095, 0.065, 0.12, 26);
      potos(put, M.hoja, 4.78, 0.53, 7.6, rand, { largo: 0.13, guias: 7, copa: 0.15 });
    });
    ground(4.78, 7.62, 0.6, 1.1, 0.024);
    block(4.78, 7.62, 0.56, 1.06);
    piece('mesa-lateral', () => {
      cyl(M.teca, 6.22, 0.5, 6.3, 0.21, 0.21, 0.03, 36);
      for (let i = 0; i < 3; i++) cyl(M.teca, 6.22 + Math.cos(i * 2.1) * 0.15, 0, 6.3 + Math.sin(i * 2.1) * 0.15, 0.015, 0.012, 0.5, 10);
    });
    piece('lampara', () => mimbre(6.22, 0.53, 6.3, 0.105, 0.3, L), { luz: L });
    ground(6.22, 6.3, 0.42, 0.42);
    block(6.22, 6.3, 0.4, 0.4);
    piece('mueble-tv', () => {
      box(M.teca, 3.43, 0.14, 8.1, 0.36, 0.34, 1.6);
      for (let i = 0; i < 3; i++) front(3.62, 0.155, 7.57 + i * 0.53, 0.53, 0.31, 'e', M.teca);
      for (const a of [-0.7, 0.7]) box(M.black, 3.43, 0, 8.1 + a, 0.28, 0.14, 0.04);
      canasta(3.42, 0.48, 7.5, 0.09, 0.12);
    });
    piece('televisor', () => box(M.screen, 3.28, 0.92, 8.1, 0.045, 0.72, 1.26));
    ground(3.43, 8.1, 0.4, 1.6);
    block(3.43, 8.1, 0.4, 1.6);
    piece('cuadro', () => {
      box(M.teca, 6.465, 1.35, 7.62, 0.03, 0.62, 0.92);
      box(M.linen, 6.447, 1.39, 7.62, 0.01, 0.54, 0.84);
      box(M.greyFabric, 6.44, 1.47, 7.62, 0.006, 0.2, 0.66);
      box(M.manta, 6.437, 1.47, 7.5, 0.006, 0.11, 0.36);
    });
    macetero(3.52, 9.62, 0.34, 0.4, 0.95, { hojas: 9, flores: 1 });

    // ---------- habitación principal ----------
    piece('alfombra-cuarto', () => box(M.yute, 1.45, 0, 1.55, 1.75, 0.016, 2.1));
    kit.bed(0.1, 1.55, 0, 1, { ancho: 1.45, tela: 'camaSJ', noches: [], mat: M.teca });
    piece('cama', () => {
      for (const v of [-0.36, 0.36]) puff(M.olivo, 0.66, 0.6, 1.55 + v, 0.17, 0.42, 0.44, 0, 0);
      soft(M.manta, 1.82, 0.575, 1.55, 0.52, 0.028, 1.47, 0.012);
      for (const s of [-1, 1]) soft(M.manta, 1.82, 0.27, 1.55 + s * 0.755, 0.52, 0.32, 0.02, 0.008);
    });
    for (const z of [0.52, 2.58]) {
      piece('mesa-noche', () => {
        soft(M.teca, 0.32, 0.1, z, 0.42, 0.4, 0.42, 0.01);
        box(M.black, 0.532, 0.3, z, 0.006, 0.006, 0.4);
        box(M.steel, 0.54, 0.4, z, 0.018, 0.012, 0.13);
        for (const a of [-0.17, 0.17]) for (const c of [-0.17, 0.17]) box(M.teca, 0.32 + a, 0, z + c, 0.035, 0.1, 0.035);
      });
      piece('lampara', () => mimbre(0.27, 0.5, z, 0.085, 0.25, L + 1), { luz: L + 1 });
      ground(0.32, z, 0.42, 0.42);
      block(0.32, z, 0.42, 0.42);
    }
    piece('comoda', () => {
      box(M.teca, 2.88, 0.1, 1.5, 0.38, 0.75, 1.15);
      for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) front(2.685, 0.115 + k * 0.245, 1.215 + i * 0.57, 0.57, 0.24, 'w', M.teca);
      box(M.teca, 2.88, 0.85, 1.5, 0.41, 0.025, 1.18);
      for (const c of [-0.5, 0.5]) box(M.teca, 2.88, 0, 1.5 + c, 0.34, 0.1, 0.05);
      canasta(2.9, 0.875, 1.85, 0.09, 0.13);
    });
    florero(2.9, 0.875, 1.2, 0.5);
    ground(2.88, 1.5, 0.4, 1.15);
    block(2.88, 1.5, 0.4, 1.17);
    piece('ropero', () => kit.wardrobe(2.9, 3.98, 0.37, 1, M.teca));
    curtain('x', 0.17, 0.12, 0.5);
    curtain('x', 0.17, 2.7, 3.05);
    rod('x', 0.17, 0.1, 3.06);

    // ---------- baño ----------
    piece('ducha', () => {
      box(M.cemento, 0.56, 0, 5.05, 0.94, 0.025, 1.72);
      box(M.cemento, 0.09, 0.025, 5.05, 0.02, 2.3, 1.74);
      box(M.cemento, 0.56, 0.025, 4.19, 0.94, 2.3, 0.02);
      box(M.cemento, 0.56, 0.025, 5.91, 0.94, 2.3, 0.02);
      box(M.black, 0.103, 1.15, 5.05, 0.006, 0.3, 0.34);
      frasco(0.13, 1.16, 5.0, 0.026, 0.12, M.soil);
      frasco(0.13, 1.16, 5.1, 0.026, 0.14, M.soil);
      box(M.mampara, 1.03, 0.025, 5.42, 0.012, 2.05, 0.96);
      box(M.steel, 1.03, 2.075, 5.42, 0.03, 0.025, 0.96);
      box(M.steel, 1.03, 0.025, 4.94, 0.024, 2.05, 0.02);
      cyl(M.steel, 0.56, 1.0, 5.86, 0.012, 0.012, 1.15, 10);
      box(M.steel, 0.56, 2.13, 5.7, 0.02, 0.02, 0.34);
      cyl(M.steel, 0.56, 2.1, 5.54, 0.12, 0.12, 0.02, 28);
      cyl(M.steel, 0.4, 1.05, 5.88, 0.035, 0.035, 0.05, 18);
    });
    block(0.56, 5.45, 0.94, 0.95);
    girado(1.42, 5.92, PI, () => piece('inodoro', () => {
      kit.toilet(0, 0);
    }));
    girado(2.42, 5.92, PI, () => {
      piece('lavamanos', () => {
        box(M.cemento, 0, 0.72, 0.25, 1.26, 0.15, 0.5);
        for (const s of [-1, 1]) box(M.cemento, s * 0.6, 0, 0.25, 0.07, 0.72, 0.5);
        soft(M.basin, 0, 0.862, 0.27, 0.56, 0.01, 0.32, 0.004);
        box(M.cemento, 0, 0.7, 0.27, 0.5, 0.05, 0.28);
        cyl(M.steel, 0, 0.87, 0.07, 0.014, 0.014, 0.2, 10);
        box(M.steel, 0, 1.06, 0.14, 0.022, 0.018, 0.15);
        box(M.teca, 0, 0.22, 0.25, 1.13, 0.04, 0.44);
        canasta(-0.28, 0.26, 0.25, 0.14, 0.18);
        for (let i = 0; i < 4; i++) soft(i % 2 ? M.linen : M.sofaSJClaro, 0.26, 0.26 + i * 0.055, 0.25, 0.36, 0.055, 0.28, 0.022);
        frasco(0.32, 0.87, 0.1, 0.03, 0.13, M.soil);
        cyl(M.ceramic, -0.46, 0.87, 0.2, 0.065, 0.05, 0.1, 22);
        potos(put, M.hoja, -0.46, 0.96, 0.2, rand, { largo: 0.42, guias: 8, copa: 0.11, hacia: PI / 2 });
      });
      piece('espejo', () => {
        box(M.teca, 0, 1.24, 0.014, 1.12, 0.92, 0.026);
        box(M.mirror, 0, 1.29, 0.024, 1.02, 0.82, 0.02);
        box(M.led, 0, 1.222, 0.018, 1.04, 0.012, 0.018);
        refleja(0, 1.7, 0.037, 1.02, 0.82);
      });
      ground(0, 0.25, 1.26, 0.5);
      block(0, 0.25, 1.26, 0.52);
      for (const s of [-0.35, 0.35]) foco(s, 1.21, 0.1, { dentro: 0.8, fuera: 0.05, k: 0.3 });
    });
    piece('alfombra-bano', () => soft(M.yute, 1.75, 0, 4.85, 0.75, 0.016, 0.45, 0.006));

    // ---------- segundo dormitorio ----------
    piece('litera', () => {
      const [x, z, w, l] = [0.6, 8.55, 0.98, 2.05];
      for (const a of [-1, 1]) for (const c of [-1, 1]) box(M.teca, x + a * (w / 2 - 0.03), 0, z + c * (l / 2 - 0.03), 0.065, 1.78, 0.065);
      for (const y of [0.28, 1.22]) {
        box(M.teca, x, y, z, w - 0.02, 0.07, l - 0.04);
        for (const a of [-1, 1]) box(M.teca, x + a * (w / 2 - 0.02), y, z, 0.03, 0.15, l);
        soft(M.linen, x, y + 0.07, z, w - 0.12, 0.16, l - 0.14, 0.05);
        soft(M.literaSJ, x, y + 0.13, z - 0.2, w - 0.09, 0.13, l - 0.62, 0.055);
        puff(M.linen, x, y + 0.2, z + 0.72, 0.62, 0.13, 0.4);
        for (const c of [-1, 1]) for (const k of [0.25, 0.4]) box(M.teca, x, y + k, z + c * (l / 2 - 0.03), w - 0.1, 0.05, 0.03);
      }
      box(M.teca, x + w / 2 - 0.02, 1.62, z + 0.28, 0.03, 0.08, l - 0.6);
      box(M.teca, x + w / 2 - 0.02, 1.48, z + 0.28, 0.03, 0.05, l - 0.6);
      for (const c of [-0.98, -0.64]) box(M.teca, x + w / 2 + 0.02, 0, z + c, 0.035, 1.7, 0.035);
      for (let i = 1; i < 6; i++) box(M.teca, x + w / 2 + 0.02, i * 0.27, z - 0.81, 0.03, 0.03, 0.34);
    });
    ground(0.6, 8.55, 1, 2.05);
    block(0.6, 8.55, 1.05, 2.08);
    piece('armario', () => {
      box(M.teca, 1.0, 0.06, 6.36, 1.7, 2.1, 0.54);
      for (let i = 0; i < 4; i++) {
        box(M.teca, 0.3625 + i * 0.425, 0.08, 6.64, 0.415, 2.06, 0.02);
        box(M.black, 0.3625 + i * 0.425 + (i % 2 ? -0.17 : 0.17), 1, 6.655, 0.014, 0.22, 0.016);
      }
      box(M.black, 1.0, 0, 6.34, 1.6, 0.06, 0.46);
    });
    ground(1.0, 6.36, 1.7, 0.55);
    block(1.0, 6.36, 1.72, 0.58);
    piece('escritorio', () => {
      soft(M.teca, 2.8, 0.73, 8.9, 0.48, 0.035, 1.1, 0.01);
      for (const a of [-0.2, 0.2]) for (const c of [-0.5, 0.5]) box(M.black, 2.8 + a, 0, 8.9 + c, 0.03, 0.73, 0.03);
      canasta(2.88, 0.765, 9.28, 0.07, 0.1);
      for (let i = 0; i < 4; i++) box([M.olivo, M.clothA, M.terracotta, M.linen][i], 2.92, 0.765, 8.5 + i * 0.035, 0.17, 0.22 - i * 0.012, 0.03);
    });
    silla(2.42, 8.9, PI / 2);
    ground(2.8, 8.9, 0.5, 1.1);
    block(2.7, 8.9, 0.75, 1.1);
    piece('alfombra-cuarto', () => box(M.yute, 1.75, 0, 7.75, 1.1, 0.016, 1.6));
    curtain('x', Z - 0.17, 0.35, 0.72);
    curtain('x', Z - 0.17, 2.48, 2.85);
    rod('x', Z - 0.17, 0.3, 2.9);

    // ---------- terraza ----------
    const [mx, mz] = [2.55, -1.95];
    piece('mesa-terraza', () => {
      for (let i = 0; i < 5; i++) box(M.teca, mx, 0.72, mz - 0.32 + i * 0.16, 1.75, 0.04, 0.15);
      for (const a of [-0.78, 0.78]) {
        for (const c of [-0.34, 0.34]) box(M.black, mx + a, 0, mz + c, 0.05, 0.72, 0.05);
        for (const y of [0, 0.67]) box(M.black, mx + a, y, mz, 0.05, 0.05, 0.7);
      }
      canasta(mx, 0.76, mz, 0.19, 0.03);
    });
    florero(mx, 0.79, mz, 0.58);
    for (const c of [-0.68, 0.68]) {
      piece('banca', () => {
        for (let i = 0; i < 2; i++) box(M.teca, mx, 0.42, mz + c - 0.08 + i * 0.16, 1.6, 0.035, 0.15);
        for (const a of [-0.7, 0.7]) {
          for (const e of [-0.13, 0.13]) box(M.black, mx + a, 0, mz + c + e, 0.04, 0.42, 0.04);
          for (const y of [0, 0.38]) box(M.black, mx + a, y, mz + c, 0.04, 0.04, 0.3);
        }
      });
      ground(mx, mz + c, 1.6, 0.32);
      block(mx, mz + c, 1.6, 0.32);
    }
    ground(mx, mz, 1.75, 0.8);
    block(mx, mz, 1.72, 0.78);
    macetero(0.42, -0.5, 0.5, 0.52, 1.35, { hojas: 13, flores: 5 });
    macetero(6.14, -3.35, 0.44, 0.46, 1.2, { hojas: 11, flores: 4 });
    macetero(0.42, -3.3, 0.44, 0.46, 1.15, { hojas: 11, flores: 4 });
    piece('farol', () => mimbre(6.18, 0, -0.42, 0.17, 0.42, L));
    foco(6.18, 0.45, -0.42, { dir: 1, dentro: 0.3, fuera: -0.6, k: 0.5 });
    ground(6.18, -0.42, 0.36, 0.36);
    block(6.18, -0.42, 0.36, 0.36);

    // ---------- patio y frente ----------
    const mata = (x, z, s, o) => heliconia(put, M.hoja, x, -0.13, z, s, rand, o);
    for (let i = 0; i < 7; i++) mata(0.4 + i * 0.95, FO + (i > 2 ? 0.22 : 0.55), i > 2 ? 0.62 : 0.85 + rand() * 0.45, { hojas: 9, flores: i % 2 ? 3 : 1 });
    for (const [x, z, s] of [[0.5, -4.5, 1.3], [0.55, -5.7, 1.15]]) mata(x, z, s, { hojas: 12, flores: 4 });
    box(M.soil, 2.65, -0.13, Z + 0.42, 5.0, 0.08, 0.6);
    for (let i = 0; i < 7; i++) mata(0.45 + i * 0.72, Z + 0.42, 0.62 + rand() * 0.28, { hojas: 9, flores: i % 2 ? 0 : 3 });
    block(2.65, Z + 0.42, 5.0, 0.55);
    soft(M.vaciado, 5.92, -0.13, Z + 0.42, 1.2, 0.12, 0.66, 0.01);
    for (const [x, col] of [[1.75, M.pintura], [4.25, M.pintura2]]) {
      const g = auto(); // mirando a la vivienda
      for (const [k, mat] of [['pintura', col], ['oscuro', M.caucho], ['acero', M.steel], ['luz', M.ceramic], ['roja', M.red]]) put(g[k], mat, x, -0.055, 13.05, -PI / 2);
      ground(x, 13.05, 1.8, 4.2, -0.045);
      block(x, 13.05, 1.85, 4.3);
    }
    for (const x of [0.55, 3.0, 5.45]) box(M.raya, x, -0.05, 13.1, 0.08, 0.006, 4.2);
    kit.electrica(electrico('sanjuan'));
    kit.sanitaria(sanitario('sanjuan'), (z) => (z < 5 ? 0 : -0.045));
  }

  // ---------- las dos viviendas ----------
  vivienda(0);
  espejo(X, () => vivienda(1));

  // ---------- lo que comparten ----------
  const [p0, p1, pz0, pz1] = POOL;
  box(M.wall, X, alto(X) - 0.02, (TE + Z) / 2 + 0.1, T + 0.02, 0.5, Z - TE + 0.3);
  box(M.vaciado, X, alto(X) + 0.48, (TE + Z) / 2 + 0.1, T + 0.07, 0.06, Z - TE + 0.36);
  box(M.wall, X, 0, TE / 2, T, alto(X), -TE);
  block(X, TE / 2, T, -TE);
  box(M.vaciado, X, 0, TE + 0.1, 0.3, alto(X), 0.3);
  box(M.wall, X, -0.13, (FO + TE) / 2, T, 1.05, TE - FO);
  box(M.vaciado, X, 0.92, (FO + TE) / 2, T + 0.05, 0.05, TE - FO);
  block(X, (FO + TE) / 2, T, TE - FO);
  // Borde de la piscina
  for (const s of [-1, 1]) box(M.vaciado, X + s * 3.15, -0.13, (pz0 + pz1) / 2 - 0.1, 0.3, 0.145, pz1 - pz0 + 0.2);
  box(M.vaciado, X, -0.13, pz0 - 0.1, 6.0, 0.145, 0.2);
  box(M.vaciado, X, -0.13, pz1 + 0.09, 6.6, 0.148, 0.18);
  block(X, (pz0 + pz1) / 2, p1 - p0 + 0.1, pz1 - pz0 + 0.1);
  // Bomba y filtro
  box(M.steel, 2 * X - 0.45, -0.1, -6.45, 0.5, 0.6, 0.7);
  block(2 * X - 0.45, -6.45, 0.5, 0.7);
  floor(M.adoquin, -h, 2 * X + h, Z + h, 15.35, -0.055);
  box(M.vaciado, X, -0.13, 15.4, 2 * X + 0.2, 0.09, 0.12);

  // Puertas principales: cada una se abre al acercarse
  const puerta = (x, s) => {
    const g = leaf(0.94);
    g.position.set(x, 0, Z);
    g.rotation.y = s > 0 ? PI : 0;
    return g;
  };
  const frontDoor = puerta(6.38, 1);
  const otras = [{ hoja: puerta(2 * X - 6.38, -1), x: 2 * X - 5.9, z: Z, giro: (k) => k * 1.62 }];

  const out = kit.finish();
  const techo = out.root.children.filter((m) => [M.chapaArriba, M.chapaAbajo, M.estructura].includes(m.material));
  const agua = (sky) => piscina({ x0: p0, x1: p1, z0: pz0, z1: pz1, y: -0.045, medio: X, sky });
  return { ...out, techo, agua, otras, frontDoor, tv: { x: 3.306, y: 1.28, z: 8.1, ry: PI / 2, w: 1.22, h: 0.68 } };
}
