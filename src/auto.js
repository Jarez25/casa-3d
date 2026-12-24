// Auto genérico: carrocería por secciones, cabina de vidrio, techo, ruedas y luces
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
// Une secciones redondeadas a lo largo de x: [x, y0, y1, medio ancho abajo, medio ancho arriba]
function casco(secs, exp = 5, N = 36, pasos = 60) {
  const cs = [1, 2, 3, 4].map((k) => new THREE.CatmullRomCurve3(secs.map((s) => new THREE.Vector3(s[0], s[k], 0)), false, 'centripetal'));
  const pos = [];
  for (let i = 0; i <= pasos; i++) {
    const [y0, y1, a, b] = cs.map((c) => c.getPoint(i / pasos).y);
    const x = cs[0].getPoint(i / pasos).x;
    for (let j = 0; j <= N; j++) {
      const t = (j / N) * PI * 2;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      const r = (Math.abs(c) ** exp + Math.abs(s) ** exp) ** (-1 / exp);
      const v = (s * r + 1) / 2;
      pos.push(x, y0 + (y1 - y0) * v, c * r * (a + (b - a) * v));
    }
  }
  const ix = [];
  for (let i = 0; i < pasos; i++) for (let j = 0; j < N; j++) {
    const k = i * (N + 1) + j;
    ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
  }
  for (const [i, s] of [[0, 1], [pasos, -1]]) for (let j = 1; j < N - 1; j++) {
    const k = i * (N + 1);
    s > 0 ? ix.push(k, k + j, k + j + 1) : ix.push(k, k + j + 1, k + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g.toNonIndexed();
}
const caja = (x, y, z, w, h, d, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z).toNonIndexed();

let hecho = null;
/** Mira hacia -x. Devuelve geometrías por material */
export function auto() {
  if (hecho) return Object.fromEntries(Object.entries(hecho).map(([k, g]) => [k, g.clone()]));
  const pintura = [
    casco([[-2.14, 0.34, 0.56, 0.62, 0.6], [-2.08, 0.27, 0.68, 0.78, 0.74], [-1.85, 0.23, 0.78, 0.86, 0.8], [-1.2, 0.2, 0.9, 0.89, 0.83], [-0.6, 0.2, 0.96, 0.89, 0.85], [0.4, 0.2, 0.98, 0.89, 0.85], [1.3, 0.2, 0.99, 0.89, 0.84], [1.8, 0.24, 0.97, 0.87, 0.8], [2.05, 0.3, 0.9, 0.8, 0.74], [2.12, 0.4, 0.8, 0.68, 0.64]], 5),
    casco([[-0.42, 1.35, 1.385, 0.5, 0.42], [-0.3, 1.36, 1.435, 0.62, 0.52], [0.2, 1.38, 1.475, 0.65, 0.54], [0.8, 1.37, 1.46, 0.64, 0.53], [1.12, 1.34, 1.4, 0.56, 0.46]], 3.2, 28, 24),
    ...[-1, 1].map((s) => new THREE.SphereGeometry(0.1, 14, 10).scale(0.7, 0.62, 1.1).translate(-0.62, 1.02, s * 0.97).toNonIndexed()),
    // Parantes
    ...[-1, 1].flatMap((s) => [0.32].map((x) => caja(x, 1.17, s * 0.725, 0.07, 0.42, 0.05))),
  ];
  const oscuro = [
    casco([[-1.12, 0.86, 0.92, 0.7, 0.66], [-0.75, 0.88, 1.16, 0.75, 0.64], [-0.4, 0.9, 1.38, 0.76, 0.6], [0.2, 0.9, 1.44, 0.77, 0.61], [0.85, 0.9, 1.42, 0.76, 0.6], [1.2, 0.9, 1.33, 0.75, 0.58], [1.5, 0.9, 1.1, 0.72, 0.64], [1.74, 0.88, 0.96, 0.68, 0.64]], 4),
    caja(-2.1, 0.42, 0, 0.07, 0.16, 1.05), caja(-2.13, 0.62, 0, 0.05, 0.08, 0.6), caja(2.08, 0.38, 0, 0.08, 0.14, 1.1),
  ];
  const acero = [];
  for (const x of [-1.32, 1.28]) for (const s of [-1, 1]) {
    oscuro.push(new THREE.TorusGeometry(0.245, 0.085, 12, 30).translate(x, 0.33, s * 0.81).toNonIndexed(), new THREE.CylinderGeometry(0.385, 0.385, 0.03, 30).rotateX(PI / 2).translate(x, 0.36, s * 0.872).toNonIndexed());
    oscuro.push(new THREE.TorusGeometry(0.25, 0.08, 12, 30).translate(x, 0.33, s * 0.845).toNonIndexed());
    for (let k = 0; k < 5; k++) acero.push(new THREE.BoxGeometry(0.075, 0.23, 0.02).translate(0, 0.115, 0).rotateZ((k / 5) * PI * 2).translate(x, 0.33, s * 0.9).toNonIndexed());
    acero.push(new THREE.TorusGeometry(0.215, 0.018, 8, 30).translate(x, 0.33, s * 0.9).toNonIndexed());
  }
  acero.push(caja(-2.16, 0.66, 0, 0.02, 0.025, 0.5));
  const luz = [-1, 1].map((s) => new THREE.SphereGeometry(0.15, 18, 12).scale(0.8, 0.5, 1.25).translate(-1.96, 0.69, s * 0.63).toNonIndexed());
  const roja = [-1, 1].map((s) => new THREE.SphereGeometry(0.15, 18, 12).scale(0.55, 0.55, 1.3).translate(2.01, 0.8, s * 0.6).toNonIndexed());
  hecho = Object.fromEntries(Object.entries({ pintura, oscuro, acero, luz, roja }).map(([k, l]) => [k, mergeGeometries(l)]));
  return auto();
}
