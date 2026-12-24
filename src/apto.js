import * as THREE from 'three';
import { electrico } from './electrico.js';
import { createKit } from './kit.js';
import { sanitario } from './sanitario.js';
import { MUROS, PUERTAS, SPOTS } from './plano-apto.js';

// Diseño 2: apartamento con galería y terraza. Metros; x: izquierda → derecha, z: fondo → frente.
const PI = Math.PI;
const X = 20.2; // largo total
const Z = 10.3; // muro del frente

// [x0, x1, z0, z1] de cada zona techada
const ROOMS = [[0, 4.9, 6, Z], [2.4, 4.9, 3.9, 6], [4.9, 7.7, 4.5, 8.9], [7.7, 10.2, 7, 8.9], [10.2, 12.7, 5.9, 8.9], [4.9, 12.7, 8.9, Z], [12.7, 14.6, 5.9, Z], [14.6, 16.6, 4.2, Z], [16.6, X, 3.6, Z]];

export function buildApartment(assets) {
  const kit = createKit(assets, { telas: { sofaGris: 1, sofaTerraza: 2, sillon: 1, sillaA: 1, camaA: 1, camaB: 4, camaC: 4 }, puertas: 'lacquer' });
  const { M, T, piece, put, box, soft, cyl, block, puff, curtain, rod, ground, wall, floor, leaf, openDoor, potted, flores, front, sofa, bed, wardrobe, toilet, vanity, shower } = kit;
  const h = T / 2;

  // ---------- muros ----------
  for (const m of MUROS) wall(...m);

  // ---------- pisos y techo ----------
  const wet = (r) => (r[0] === 2.4 && r[2] === 3.9) || r[2] === 7;
  kit.herringbone(ROOMS.filter((r) => !wet(r)));
  for (const r of ROOMS.filter(wet)) floor(M.tile, ...r);
  floor(M.terracotta, 17, X, 0.2, 3.6);
  for (const [x0, x1, z0, z1] of [...ROOMS, [17, X, 0.2, 3.6]]) box(M.concrete, (x0 + x1) / 2, -0.14, (z0 + z1) / 2, x1 - x0 + 0.4, 0.13, z1 - z0 + 0.4);
  kit.ceil(ROOMS);
  kit.spots(SPOTS);

  // ---------- puertas ----------
  for (const d of PUERTAS) openDoor(...d);
  const frontDoor = leaf(0.9);
  frontDoor.children[0].material = M.walnut;
  frontDoor.position.set(16.12, 0, Z);
  frontDoor.rotation.y = PI;

  // ---------- sala ----------
  piece('alfombra-sala', () => box(M.rug, 18.6, 0, 8.25, 2.9, 0.016, 2.5));
  piece('sofa', () => sofa(18.7, 6.78, 2, 3, 1, 'sofaGris'));
  // Mesas nido redondas
  const roundTable = (x, z, r, y, mat = M.black) => {
    cyl(mat, x, y - 0.03, z, r, r, 0.03, 48);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + 0.4;
      cyl(mat, x + Math.cos(a) * r * 0.8, 0, z + Math.sin(a) * r * 0.8, 0.011, 0.011, y - 0.03, 10);
    }
    ground(x, z, r * 2, r * 2, 0.024);
    block(x, z, r * 1.8, r * 1.8);
  };
  piece('mesa-centro', () => {
    roundTable(18.45, 8.15, 0.38, 0.4);
    roundTable(19.05, 8.4, 0.26, 0.33, M.walnut);
  });
  flores(18.45, 0.4, 8.15, 'sala');
  piece('mueble-tv', () => {
    box(M.lacquer, 18.6, 0.16, 10, 2, 0.32, 0.4);
    for (let i = 0; i < 3; i++) box(M.lacquer, 17.94 + i * 0.66, 0.175, 9.79, 0.64, 0.29, 0.02);
    for (const a of [-0.85, 0.85]) for (const b of [-0.13, 0.13]) box(M.walnut, 18.6 + a, 0, 10 + b, 0.04, 0.16, 0.04);
  });
  ground(18.6, 10, 2, 0.45);
  block(18.6, 10, 2, 0.45);
  piece('televisor', () => box(M.screen, 18.6, 0.95, 10.18, 1.4, 0.8, 0.05));
  potted(19.85, 9.55, 0.58);
  curtain('z', 20.03, 7.15, 7.6);
  curtain('z', 20.03, 9.18, 9.45);
  rod('z', 20.03, 7.1, 9.5);
  // Balcón francés
  box(M.concrete, X + 0.42, -0.1, 8.4, 0.7, 0.1, 1.9);
  const rail = (dir, at, a, b, top, mat = M.black) => {
    const w = b - a;
    const m = (a + b) / 2;
    const bar = (s, y, l, t, d) => (dir === 'x' ? box(mat, s, y, at, l, t, d) : box(mat, at, y, s, d, t, l));
    bar(m, top, w, 0.04, 0.05);
    bar(m, 0.08, w, 0.025, 0.03);
    for (let s = a + 0.02; s <= b; s += 0.11) bar(s, 0.08, 0.014, top - 0.08, 0.014);
    dir === 'x' ? block(m, at, w, 0.08) : block(at, m, 0.08, w);
  };
  rail('z', X + 0.75, 7.45, 9.35, 1);
  rail('x', 7.46, X + 0.1, X + 0.75, 1);
  rail('x', 9.34, X + 0.1, X + 0.75, 1);

  // ---------- galería ----------
  // Sillón redondo: respaldo curvo de 230° y asiento; ry = hacia dónde mira
  function armchair(x, z, ry) {
    const back = [[0.3, 0.14], [0.39, 0.14], [0.42, 0.3], [0.42, 0.68], [0.385, 0.74], [0.34, 0.72], [0.32, 0.6], [0.3, 0.3], [0.3, 0.14]].map(([r, y]) => new THREE.Vector2(r, y));
    const arc = PI * 1.28;
    put(new THREE.LatheGeometry(back, 48, PI - arc / 2, arc), M.sillon, x, 0, z, ry);
    for (const s of [-1, 1]) {
      const a = PI + (s * arc) / 2;
      put(new THREE.CapsuleGeometry(0.06, 0.485, 6, 14), M.sillon, x + Math.sin(a + ry) * 0.36, 0.443, z + Math.cos(a + ry) * 0.36);
    }
    const seat = [[0.001, 0.2], [0.29, 0.2], [0.325, 0.24], [0.325, 0.37], [0.29, 0.42], [0.15, 0.435], [0.001, 0.438]].map(([r, y]) => new THREE.Vector2(r, y));
    put(new THREE.LatheGeometry(seat, 48), M.sillonClaro, x, 0, z);
    cyl(M.walnut, x, 0, z, 0.24, 0.22, 0.2, 32);
    ground(x, z, 0.8, 0.8);
    block(x, z, 0.8, 0.8);
  }
  piece('sillon', () => armchair(19.45, 4.25, -PI / 2 - 0.25));
  piece('sillon', () => armchair(19.45, 5.5, -PI / 2 + 0.25));
  piece('mesa-auxiliar', () => {
    cyl(M.quartz, 18.65, 0.47, 4.88, 0.27, 0.27, 0.03, 48);
    cyl(M.steel, 18.65, 0.02, 4.88, 0.025, 0.025, 0.45, 16);
    cyl(M.steel, 18.65, 0, 4.88, 0.17, 0.17, 0.02, 40);
  });
  ground(18.65, 4.88, 0.5, 0.5);
  block(18.65, 4.88, 0.45, 0.45);
  potted(16.98, 3.98, 0.55);

  // ---------- terraza ----------
  piece('sofa-terraza', () => sofa(18.75, 0.82, 1.9, 2, 1, 'sofaTerraza'));
  piece('mesa-terraza', () => {
    for (const [x, z, r, y] of [[18.35, 1.95, 0.36, 0.42], [19.15, 2.15, 0.28, 0.34]]) {
      cyl(M.walnut, x, y - 0.035, z, r, r, 0.035, 48);
      cyl(M.walnut, x, 0, z, r * 0.62, r * 0.78, y - 0.035, 40);
      ground(x, z, r * 2, r * 2);
      block(x, z, r * 1.8, r * 1.8);
    }
  });
  potted(19.8, 3.1, 0.72);
  rail('z', X, 0.28, 3.52, 1.02);

  // ---------- comedor ----------
  const DX = 14.6;
  const DZ = 7.6;
  piece('mesa-comedor', () => {
    soft(M.walnut, DX, 0.715, DZ, 0.92, 0.045, 1.75, 0.012);
    for (const s of [-1, 1]) {
      box(M.black, DX, 0, DZ + s * 0.62, 0.6, 0.03, 0.08);
      box(M.black, DX, 0.03, DZ + s * 0.62, 0.08, 0.685, 0.08);
    }
  });
  flores(DX, 0.76, DZ, 'comedor');
  for (const s of [-1, 1]) for (const dz of [-0.56, 0, 0.56]) {
    const x = DX + s * 0.62;
    const z = DZ + dz;
    piece('silla', () => {
      soft(M.sillaA, x, 0.42, z, 0.44, 0.07, 0.43, 0.03);
      soft(M.sillaA, x + s * 0.2, 0.58, z, 0.05, 0.32, 0.43, 0.022, 0);
      for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) box(M.black, x + a, 0, z + b, 0.026, a * s > 0 ? 0.62 : 0.43, 0.026);
    });
    cyl(M.ceramic, DX + s * 0.29, 0.761, z, 0.115, 0.085, 0.014, 28);
  }
  ground(DX, DZ, 1.7, 1.9);
  block(DX, DZ, 1.72, 1.85);
  for (const z of [DZ - 0.4, DZ + 0.4]) piece('colgante', () => {
    cyl(M.black, DX, 1.95, z, 0.006, 0.006, 0.75, 6);
    cyl(M.shade0, DX, 1.78, z, 0.05, 0.14, 0.18, 24);
  }, { luz: 0 });
  piece('consola', () => {
    box(M.lacquer, 13.1, 0.12, 7.4, 0.36, 0.72, 1.5);
    for (let i = 0; i < 3; i++) front(13.29, 0.14, 6.9 + i * 0.5, 0.5, 0.68, 'e', M.lacquer);
    box(M.walnut, 13.1, 0.84, 7.4, 0.4, 0.03, 1.54);
    box(M.black, 13.1, 0, 7.4, 0.28, 0.12, 1.4);
  });
  ground(13.1, 7.4, 0.4, 1.5);
  block(13, 7.4, 0.6, 1.5);
  piece('cuadro', () => {
    box(M.black, 12.795, 1.2, 7.4, 0.03, 0.85, 1.2);
    box(M.linen, 12.813, 1.25, 7.4, 0.01, 0.75, 1.1);
    box(M.terracotta, 12.82, 1.28, 7.6, 0.006, 0.44, 0.46);
    box(M.greyFabric, 12.822, 1.5, 7.2, 0.006, 0.4, 0.4);
  });

  // ---------- cocina ----------
  piece('refrigerador', () => {
    box(M.steel, 15.02, 0.03, 4.6, 0.66, 1.86, 0.62);
    box(M.black, 15.02, 0.72, 4.915, 0.64, 0.012, 0.008);
    for (const [y, l] of [[0.95, 0.6], [0.4, 0.25]]) box(M.steel, 15.28, y, 4.935, 0.02, l, 0.03);
  });
  block(15.02, 4.58, 0.68, 0.64);
  piece('cocina', () => {
    const z = 4.58;
    box(M.black, 15.94, 0, 4.55, 1.14, 0.1, 0.5);
    box(M.lacquer, 15.94, 0.1, z, 1.14, 0.78, 0.56);
    front(15.65, 0.11, 4.87, 0.56, 0.76, 's', M.lacquer);
    box(M.quartz, 15.94, 0.88, 4.6, 1.16, 0.045, 0.62);
    box(M.black, 16.27, 0, 5.55, 0.46, 0.1, 1.4);
    box(M.lacquer, 16.24, 0.1, 5.56, 0.56, 0.78, 1.36);
    front(15.95, 0.11, 6, 0.5, 0.76, 'w', M.lacquer);
    box(M.quartz, 16.22, 0.88, 5.57, 0.62, 0.045, 1.38);
    box(M.steel, 15.68, 0.926, 4.6, 0.46, 0.006, 0.4);
    box(M.black, 15.68, 0.928, 4.6, 0.38, 0.006, 0.32);
    cyl(M.steel, 15.68, 0.925, 4.36, 0.016, 0.016, 0.34, 10);
    put(new THREE.TorusGeometry(0.075, 0.013, 8, 16, PI), M.steel, 15.68, 1.265, 4.435, PI / 2);
    box(M.walnut, 16.35, 1.5, 5.9, 0.34, 0.7, 0.64);
    front(16.17, 1.5, 5.9, 0.64, 0.7, 'w');
    box(M.walnut, 16.35, 1.5, 4.68, 0.34, 0.7, 0.66);
    front(16.17, 1.5, 4.83, 0.36, 0.7, 'w');
  });
  piece('estufa', () => {
    box(M.black, 16.22, 0.925, 5.32, 0.5, 0.012, 0.6);
    for (const dz of [-0.16, 0.16]) for (const dx of [-0.12, 0.12]) put(new THREE.TorusGeometry(0.07, 0.009, 6, 20).rotateX(PI / 2), M.steel, 16.22 + dx, 0.945, 5.32 + dz);
    box(M.black, 15.945, 0.2, 5.4, 0.02, 0.55, 0.6);
    box(M.steel, 16.3, 1.62, 5.32, 0.44, 0.08, 0.6);
    box(M.steel, 16.4, 1.69, 5.32, 0.24, 1.01, 0.26);
  });
  block(15.94, 4.58, 1.2, 0.66);
  block(16.24, 5.56, 0.62, 1.42);

  // ---------- habitaciones ----------
  const rug = (x, z, w, d) => piece('alfombra-cuarto', () => box(M.rug, x, 0, z, w, 0.018, d));
  rug(1.9, 8, 2.4, 2.6);
  bed(0.1, 8, 0, 1, { tela: 'camaA', noches: [-1.13, 1.13] });
  piece('ropero', () => wardrobe(6.2, 8.5, 4.54, -1, M.lacquer));
  piece('cuadro', () => {
    box(M.black, 0.095, 1.35, 8, 0.03, 0.75, 1.1);
    box(M.navy, 0.113, 1.39, 8, 0.01, 0.67, 1.02);
    box(M.greyFabric, 0.12, 1.42, 7.75, 0.006, 0.3, 0.45);
    box(M.linen, 0.122, 1.7, 8.2, 0.006, 0.28, 0.4);
  });
  curtain('x', 10.13, 0.82, 1.2);
  curtain('x', 10.13, 2.8, 3.18);
  rod('x', 10.13, 0.78, 3.22);

  bed(5, 6.1, 0, 2, { ancho: 1.5, tela: 'camaB', noches: [-1.03, 1.03] });
  // Cómoda de seis gavetas
  piece('comoda', () => {
    box(M.lacquer, 5.2, 0.1, 8.1, 0.4, 0.75, 1.05);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) front(5.41, 0.115 + k * 0.245, 7.84 + i * 0.52, 0.52, 0.24, 'e', M.lacquer);
    box(M.walnut, 5.2, 0.85, 8.1, 0.43, 0.025, 1.08);
    for (const b of [-0.45, 0.45]) box(M.black, 5.2, 0, 8.1 + b, 0.3, 0.1, 0.04);
  });
  ground(5.2, 8.1, 0.45, 1.05);
  block(5.2, 8.1, 0.44, 1.05);
  piece('escritorio', () => {
    box(M.walnut, 7.36, 0.72, 7.9, 0.5, 0.035, 1.1);
    box(M.walnut, 7.38, 0.6, 7.9, 0.42, 0.12, 1.02);
    for (const a of [-0.2, 0.2]) for (const b of [-0.5, 0.5]) box(M.black, 7.36 + a, 0, 7.9 + b, 0.03, 0.72, 0.03);
    box(M.screen, 7.5, 0.86, 7.85, 0.025, 0.34, 0.58);
    box(M.steel, 7.5, 0.755, 7.85, 0.05, 0.12, 0.05);
    box(M.steel, 7.48, 0.755, 7.85, 0.16, 0.01, 0.2);
  });
  piece('silla', () => {
    soft(M.sillaA, 6.98, 0.42, 7.85, 0.42, 0.07, 0.43, 0.03);
    soft(M.sillaA, 6.79, 0.58, 7.85, 0.05, 0.32, 0.43, 0.022);
    for (const a of [-0.17, 0.17]) for (const b of [-0.18, 0.18]) box(M.black, 6.98 + a, 0, 7.85 + b, 0.026, a < 0 ? 0.62 : 0.43, 0.026);
  });
  block(7.25, 7.9, 0.8, 1.1);

  for (const z of [6.48, 7.58]) bed(12.6, z, PI, 3, { ancho: 0.9, tela: 'camaC', id: 'cama-individual', noches: [] });
  piece('comoda-nido', () => {
    box(M.lacquer, 10.78, 0.02, 8.6, 1, 1.05, 0.4);
    for (const a of [-0.25, 0.25]) {
      box(M.lacquer, 10.78 + a, 0.05, 8.39, 0.48, 0.98, 0.02);
      box(M.steel, 10.78 + a * 0.2, 0.5, 8.37, 0.014, 0.16, 0.02);
    }
    box(M.walnut, 10.78, 1.07, 8.6, 1.03, 0.025, 0.43);
  });
  ground(10.78, 8.6, 1, 0.4);
  block(10.78, 8.6, 1, 0.42);

  // ---------- baños ----------
  vanity(3.05, 3.98, 0.86);
  piece('inodoro', () => toilet(3.82, 3.98));
  piece('tina', () => {
    const tub = [[0.001, 0.02], [0.27, 0.02], [0.3, 0.05], [0.335, 0.3], [0.36, 0.56], [0.352, 0.575], [0.335, 0.56], [0.3, 0.3], [0.25, 0.16], [0.001, 0.14]].map(([r, y]) => new THREE.Vector2(r, y));
    put(new THREE.LatheGeometry(tub, 64).scale(0.95, 1, 2.2), M.ceramic, 4.45, 0, 4.86);
    cyl(M.steel, 4.45, 0, 5.72, 0.016, 0.016, 0.85, 12);
    box(M.steel, 4.45, 0.84, 5.62, 0.022, 0.018, 0.22);
  });
  ground(4.45, 4.86, 0.6, 1.5);
  block(4.45, 4.9, 0.68, 1.62);
  vanity(8.2, 7.08, 0.72);
  piece('inodoro', () => toilet(8.9, 7.08));
  piece('ducha', () => shower(9.3, 10.12, 7.08, 8.82, 9.3));
  for (const [x, z] of [[3.2, 4.95], [8.25, 7.95]]) soft(M.greyFabric, x, 0, z, 0.7, 0.02, 0.42, 0.01);

  // ---------- acceso y jardineras ----------
  for (let i = 0; i < 4; i++) soft(M.concrete, 15.68, -0.13, 11.4 + i * 0.82, 1.25, 0.06, 0.62, 0.012);
  soft(M.concrete, 15.68, -0.13, 10.75, 1.5, 0.1, 0.6, 0.012);
  for (const [x0, x1, z] of BEDS) box(M.soil, (x0 + x1) / 2, -0.13, z, x1 - x0, 0.08, 0.9);

  kit.electrica(electrico('apartamento'));
  kit.sanitaria(sanitario('apartamento'));
  const tv = { x: 18.6, y: 1.35, z: 10.151, ry: PI, w: 1.36, h: 0.76 };
  return { ...kit.finish(), frontDoor, tv };
}

export const BEDS = [[0.1, 14.6, 10.95], [16.8, 20.2, 10.95], [5.2, 14.3, 3.6]];
export const RECTS = [...ROOMS, [17, X, 0.2, 3.6]];
export { ROOMS };
