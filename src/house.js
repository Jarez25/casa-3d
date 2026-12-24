import * as THREE from 'three';
import { electrico } from './electrico.js';
import { createKit } from './kit.js';
import { sanitario } from './sanitario.js';
import { MUROS, PUERTAS, SPOTS } from './plano-casa.js';

// Diseño 1: casa de tres habitaciones. Metros; x: izquierda → derecha, z: fondo → frente (calle).
const PI = Math.PI;

export function buildHouse(assets) {
  const kit = createKit(assets, { telas: { sofa3: 0, sofa2: 0, silla: 0, cama: 0 } });
  const { M, T, std, piece, put, box, soft, cyl, block, curtain, rod, ground, wall, floor, leaf, openDoor, potted, flores, front, sofa, bed, wardrobe, rugAt, toilet, vanity, shower } = kit;

  const XR = 5.6; // muro entre la zona social y las habitaciones
  const XE = 10.4;
  const ZF = 14; // frente de la sala
  const ZB = 14.9; // frente de la habitación 3

  for (const m of MUROS) wall(...m);

  // ---------- pisos, zócalo y cielo raso ----------
  floor(M.marble, 0, XR, 0, ZF);
  floor(M.marble, XR, 6.95, 5.5, 7.5);
  floor(M.tile, XR, XE, 0, 2.1);
  floor(M.tile, 6.95, XE, 5.5, 7.5);
  floor(M.wood, XR, XE, 2.1, 5.5);
  floor(M.wood, XR, XE, 7.5, 11.1);
  floor(M.wood, XR, XE, 11.1, ZB);
  box(M.concrete, XE / 2, -0.14, ZF / 2, XE + 0.5, 0.13, ZF + 0.5);
  box(M.concrete, 8, -0.14, 14.4, 5.3, 0.13, 1.5);

  kit.ceil([[0, XR, 0, ZF], [XR, XE, 0, ZB]]);
  kit.spots(SPOTS);

  // ---------- puertas ----------
  for (const d of PUERTAS) openDoor(...d);
  const frontDoor = leaf(0.95);
  frontDoor.position.set(5.17, 0, ZF);
  frontDoor.rotation.y = PI;

  // ---------- plantas ----------
  // ---------- cocina ----------
  piece('cocina', () => {
  box(M.black, 1.85, 0, 0.36, 3.5, 0.1, 0.5);
  box(M.black, 0.36, 0, 2.1, 0.5, 0.1, 3.1);
  box(M.walnut, 1.85, 0.1, 0.38, 3.5, 0.78, 0.56);
  box(M.walnut, 0.38, 0.1, 2.15, 0.56, 0.78, 3.0);
  for (let i = 0; i < 4; i++) front(1.08 + i * 0.68, 0.11, 0.67, 0.68, 0.76, 's');
  for (let i = 0; i < 4; i++) front(0.67, 0.11, 1.05 + i * 0.7, 0.7, 0.76, 'e');
  box(M.quartz, 1.86, 0.88, 0.39, 3.54, 0.045, 0.62);
  box(M.quartz, 0.39, 0.88, 2.19, 0.62, 0.045, 3.0);
  box(M.quartz, 1.85, 0.925, 0.095, 3.5, 0.22, 0.02);
  box(M.quartz, 0.095, 0.925, 2.15, 0.02, 0.5, 3.0);
  // fregadero y grifo
  box(M.steel, 2.3, 0.926, 0.4, 0.72, 0.006, 0.42);
  box(M.black, 2.3, 0.928, 0.4, 0.64, 0.006, 0.34);
  cyl(M.steel, 2.3, 0.925, 0.17, 0.016, 0.016, 0.34, 10);
  put(new THREE.TorusGeometry(0.075, 0.013, 8, 16, PI), M.steel, 2.3, 1.265, 0.245, PI / 2);
  });
  // cocina de gas y campana
  piece('estufa', () => {
  box(M.black, 0.4, 0.925, 2.2, 0.5, 0.012, 0.72);
  for (const dz of [-0.19, 0.19]) for (const dx of [-0.12, 0.12]) put(new THREE.TorusGeometry(0.075, 0.009, 6, 20).rotateX(PI / 2), M.steel, 0.4 + dx, 0.945, 2.2 + dz);
  box(M.black, 0.69, 0.2, 2.2, 0.02, 0.55, 0.62);
  box(M.steel, 0.34, 1.62, 2.2, 0.5, 0.09, 0.75);
  box(M.steel, 0.24, 1.7, 2.2, 0.26, 1.0, 0.3);
  });
  // muebles altos
  piece('cocina', () => {
  box(M.walnut, 0.75, 1.5, 0.26, 1.32, 0.8, 0.34);
  for (const x of [0.75, 1.17]) front(x, 1.5, 0.44, 0.44, 0.8, 's');
  box(M.walnut, 3.37, 1.5, 0.26, 0.42, 0.8, 0.34);
  front(3.37, 1.5, 0.44, 0.42, 0.8, 's');
  for (const z of [1.2, 3.12]) {
    box(M.walnut, 0.26, 1.5, z, 0.34, 0.8, 1.0);
    for (const s of [-0.25, 0.25]) front(0.44, 1.5, z + s, 0.5, 0.8, 'e');
  }
  });
  // refrigerador y torre de horno
  piece('refrigerador', () => {
  box(M.steel, 4.1, 0.03, 0.44, 0.92, 1.82, 0.68);
  box(M.black, 4.1, 0.72, 0.785, 0.9, 0.012, 0.008);
  box(M.black, 4.1, 0.74, 0.785, 0.01, 1.1, 0.008);
  for (const s of [-0.06, 0.06]) box(M.steel, 4.1 + s, 0.95, 0.81, 0.02, 0.65, 0.03);
  });
  box(M.walnut, 4.1, 1.87, 0.4, 0.94, 0.43, 0.6);
  piece('hornos', () => {
  box(M.walnut, 5.04, 0, 0.4, 0.86, 2.3, 0.6);
  front(5.04, 0.06, 0.71, 0.84, 0.6, 's');
  front(5.04, 1.75, 0.71, 0.84, 0.52, 's');
  box(M.black, 5.04, 0.72, 0.71, 0.66, 0.5, 0.025);
  box(M.black, 5.04, 1.26, 0.71, 0.66, 0.38, 0.025);
  for (const y of [1.13, 1.55]) box(M.steel, 5.04, y, 0.74, 0.52, 0.018, 0.025);
  });
  block(2.75, 0.4, 5.5, 0.7);
  block(0.39, 2.1, 0.7, 3.3);
  // isla
  piece('isla', () => {
  box(M.black, 3.05, 0, 3.4, 1.7, 0.1, 0.8);
  box(M.walnut, 3.05, 0.1, 3.4, 1.8, 0.78, 0.9);
  for (let i = 0; i < 3; i++) front(2.46 + i * 0.59, 0.11, 3.86, 0.59, 0.76, 's');
  soft(M.quartz, 3.05, 0.88, 3.4, 2.05, 0.06, 1.1, 0.015);
  });
  flores(3.1, 0.94, 3.4, 'isla');
  cyl(M.ceramic, 2.45, 0.94, 3.3, 0.17, 0.09, 0.08, 24);
  for (const [a, b] of [[-0.06, 0], [0.05, 0.05], [0.04, -0.06]]) put(new THREE.SphereGeometry(0.045, 12, 10), M.red, 2.45 + a, 1.03, 3.3 + b);
  ground(3.05, 3.4, 2, 1.1);
  block(3.05, 3.4, 2.05, 1.1);
  // colgantes
  for (const x of [2.5, 3.6]) {
    piece('colgante', () => {
      cyl(M.black, x, 1.95, 3.4, 0.006, 0.006, 0.75, 6);
      cyl(M.shade0, x, 1.78, 3.4, 0.05, 0.14, 0.18, 24);
    }, { luz: 0 });
  }

  // ---------- comedor ----------
  const DZ = 6.1;
  piece('mesa-comedor', () => {
  soft(M.glassTop ?? (M.glassTop = std({ color: '#a9c6cf', roughness: 0.04, transparent: true, opacity: 0.5 })), 2.8, 0.735, DZ, 2.0, 0.022, 1.0, 0.01);
  for (const sx of [-0.88, 0.88]) for (const sz of [-0.4, 0.4]) box(M.steel, 2.8 + sx, 0, DZ + sz, 0.045, 0.735, 0.045);
  for (const sz of [-0.4, 0.4]) box(M.steel, 2.8, 0.69, DZ + sz, 1.8, 0.035, 0.03);
  for (const sx of [-0.88, 0.88]) box(M.steel, 2.8 + sx, 0.69, DZ, 0.03, 0.035, 0.8);
  });
  flores(2.8, 0.757, DZ, 'comedor');
  for (const dx of [-0.62, 0, 0.62])
    for (const s of [-1, 1]) {
      const x = 2.8 + dx;
      const z = DZ + s * 0.68;
      piece('silla', () => {
      soft(M.silla, x, 0.42, z, 0.46, 0.09, 0.46, 0.035);
      soft(M.silla, x, 0.47, z + s * 0.21, 0.46, 0.5, 0.07, 0.03, 0, s * 0.09);
      for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) box(M.black, x + a, 0, z + b, 0.026, 0.43, 0.026);
      });
      cyl(M.ceramic, x, 0.757, DZ + s * 0.3, 0.12, 0.09, 0.014, 28);
    }
  ground(2.8, DZ, 2.1, 1.9);
  block(2.8, DZ, 2.05, 1.8);

  // ---------- sala ----------
  piece('alfombra-sala', () => box(M.rug, 2.7, 0, 10.55, 3.9, 0.016, 2.9));
  piece('sofa-3', () => sofa(2.7, 8.95, 2.35, 3, 1, 'sofa3'));
  piece('sofa-2', () => sofa(2.7, 12.3, 1.55, 2, -1, 'sofa2'));
  piece('mesa-centro', () => {
  box(M.walnut, 2.7, 0.34, 10.6, 1.25, 0.06, 0.7);
  box(M.walnut, 2.7, 0.12, 10.6, 1.1, 0.03, 0.58);
  for (const a of [-0.56, 0.56]) for (const b of [-0.29, 0.29]) box(M.walnut, 2.7 + a, 0, 10.6 + b, 0.06, 0.35, 0.06);
  });
  flores(3, 0.4, 10.6, 'sala');
  box(M.linen, 2.4, 0.4, 10.62, 0.3, 0.03, 0.22, 0.2);
  box(M.navy, 2.4, 0.43, 10.62, 0.25, 0.025, 0.18, -0.1);
  ground(2.7, 10.6, 1.3, 0.75, 0.022);
  block(2.7, 10.6, 1.25, 0.7);
  // televisor
  piece('mueble-tv', () => {
  box(M.walnut, 0.32, 0.18, 10.6, 0.4, 0.34, 2.1);
  box(M.black, 0.32, 0, 10.6, 0.3, 0.18, 1.9);
  box(M.walnut, 0.095, 0.8, 10.6, 0.02, 1.2, 2.1);
  });
  piece('televisor', () => box(M.screen, 0.13, 0.95, 10.6, 0.05, 0.86, 1.5));
  ground(0.35, 10.6, 0.5, 2.1);
  block(0.3, 10.6, 0.45, 2.1);
  potted(0.8, 7.35, 0.62);
  potted(0.8, 13.15, 0.66);
  // cuadro en el muro de las habitaciones
  piece('cuadro', () => {
  box(M.black, 5.505, 1.15, 9.3, 0.03, 0.9, 1.3);
  box(M.linen, 5.485, 1.2, 9.3, 0.01, 0.8, 1.2);
  box(M.navy, 5.478, 1.2, 9.05, 0.006, 0.42, 0.5);
  box(M.greyFabric, 5.476, 1.45, 9.5, 0.006, 0.4, 0.42);
  });

  // ---------- habitaciones ----------
  rugAt(8.6, 3.8, 2.6, 2.5);
  bed(10.3, 3.8, PI, 1);
  piece('ropero', () => wardrobe(2.3, 4.5));
  rugAt(8.75, 9.1, 2.5, 2.6);
  bed(8.75, 7.6, PI / 2, 2);
  piece('ropero', () => wardrobe(8.6, 10.9));
  rugAt(8.6, 12.95, 2.6, 2.6);
  bed(10.3, 12.95, PI, 3);
  piece('ropero', () => wardrobe(12.45, 14.7));

  // ---------- cortinas ----------
  for (const [dir, at, a, b] of [['x', 13.83, 0.62, 3.58], ['x', 14.73, 6.72, 9.48], ['z', 10.23, 8.45, 10.45]]) {
    rod(dir, at, a, b);
    curtain(dir, at, a + 0.03, a + 0.5);
    curtain(dir, at, b - 0.5, b - 0.03);
  }

  // ---------- baños ----------
  piece('ducha', () => shower(5.68, 6.95, 0.08, 2.02, 6.95));
  vanity(7.85, 0.08, 1.1);
  piece('inodoro', () => toilet(9.35, 0.08));
  piece('inodoro', () => toilet(7.55, 5.58));
  vanity(8.5, 5.58, 0.95);
  piece('ducha', () => shower(9.3, 10.32, 5.58, 7.42, 9.3));
  for (const [x, z] of [[8.6, 1.7], [8.4, 7.05]]) soft(M.navyLight, x, 0, z, 0.85, 0.02, 0.5, 0.01);

  // ---------- acceso y jardineras ----------
  for (let i = 0; i < 5; i++) soft(M.concrete, 4.7, -0.13, 14.95 + i * 0.82, 1.25, 0.06, 0.62, 0.012);
  soft(M.concrete, 4.7, -0.13, 14.35, 1.4, 0.1, 0.55, 0.012);
  for (const [x0, x1, z] of [[-0.1, 3.75, 14.65], [5.6, 10.6, 15.55], [-0.4, 10.8, -0.75]]) box(M.soil, (x0 + x1) / 2, -0.13, z, x1 - x0, 0.08, 0.95);

  kit.electrica(electrico('casa'));
  kit.sanitaria(sanitario('casa'), (z) => (z > -1.25 && z < 0 ? -0.05 : -0.13)); // jardinera del fondo
  const tv = { x: 0.157, y: 1.38, z: 10.6, ry: PI / 2 };
  return { ...kit.finish(), frontDoor, tv };
}
