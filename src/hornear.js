// Solo desarrollo: calcula la luz que rebota en cada cuarto. Lo llama herramientas/hornear.mjs
import * as THREE from 'three';
import { NY } from './luz.js';

const S = 16;
const B = 8; // sondas por tanda
const CARAS = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]];

export async function hornear({ renderer, scene, luz, parts, rebotes = 4 }) {
  const { malla, tex, uniforms: u } = luz;
  const rt = new THREE.WebGLRenderTarget(S * 6, S * B, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const cams = CARAS.map(([f, up]) => {
    const c = new THREE.PerspectiveCamera(90, 1, 0.03, 160);
    c.up.set(...up);
    c.lookAt(...f);
    c.updateMatrixWorld();
    return c;
  });
  // Dirección, base de armónicos y ángulo sólido de cada píxel
  const base = [];
  cams.forEach((c, k) => {
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const [a, b] = [((i + 0.5) / S) * 2 - 1, ((j + 0.5) / S) * 2 - 1];
      const { x, y, z } = new THREE.Vector3(a, b, -1).applyQuaternion(c.quaternion).normalize();
      const w = (4 / (S * S)) / (1 + a * a + b * b) ** 1.5;
      base.push({ k, i, j, h: [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)].map((v) => v * w) });
    }
  });
  const sondas = [];
  for (const r of malla.list) for (let iz = 0; iz < r.nz; iz++) for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < r.nx; ix++) {
    const p = new THREE.Vector3(r.x0 + ((ix + 0.5) / r.nx) * (r.x1 - r.x0), ((iy + 0.5) / NY) * r.alto, r.z0 + ((iz + 0.5) / r.nz) * (r.z1 - r.z0));
    sondas.push({ r, ix, iy, iz, p, mala: parts.some((q) => q.box.containsPoint(p) && !q.piece?.whole) });
  }
  const dato = new Float32Array(tex.image.data.length);
  const pos = (s, t) => (((s.r.off + s.iz) * NY + s.iy) * 7 * malla.nx + t * malla.nx + s.ix) * 4;
  const buf = new Float32Array(S * 6 * S * B * 4);
  const buenas = sondas.filter((s) => !s.mala);
  const old = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.needsUpdate = true;
  tex.image.data.fill(0);
  tex.needsUpdate = true;
  for (let pass = 0; pass < rebotes; pass++) {
    u.luzOn.value = pass ? 1 : 0;
    for (let n = 0; n < buenas.length; n += B) {
      const tanda = buenas.slice(n, n + B);
      renderer.setRenderTarget(rt);
      rt.scissorTest = true;
      tanda.forEach((s, row) => {
        luz.mira(s.p);
        cams.forEach((c, k) => {
          c.position.copy(s.p);
          c.updateMatrixWorld();
          rt.viewport.set(k * S, row * S, S, S);
          rt.scissor.set(k * S, row * S, S, S);
          renderer.setRenderTarget(rt);
          renderer.render(scene, c);
        });
      });
      await renderer.readRenderTargetPixelsAsync(rt, 0, 0, S * 6, S * B, buf);
      tanda.forEach((s, row) => {
        const c = new Float64Array(28);
        for (const b of base) {
          const o = ((row * S + b.j) * S * 6 + b.k * S + b.i) * 4;
          for (let m = 0; m < 9; m++) for (let e = 0; e < 3; e++) c[m * 3 + e] += Math.min(buf[o + e], 40) * b.h[m];
        }
        for (let t = 0; t < 7; t++) for (let e = 0; e < 4; e++) dato[pos(s, t) + e] = c[t * 4 + e];
        s.hecha = true;
      });
    }
    // Las que cayeron dentro de un mueble copian a sus vecinas
    let faltan = sondas.filter((s) => s.mala);
    for (const s of faltan) s.hecha = false;
    while (faltan.length) {
      const lleno = [];
      for (const s of faltan) {
        const v = sondas.filter((o) => o.hecha && o.r === s.r && Math.abs(o.ix - s.ix) + Math.abs(o.iy - s.iy) + Math.abs(o.iz - s.iz) === 1);
        if (!v.length) continue;
        for (let t = 0; t < 7; t++) for (let e = 0; e < 4; e++) dato[pos(s, t) + e] = v.reduce((q, o) => q + dato[pos(o, t) + e], 0) / v.length;
        lleno.push(s);
      }
      if (!lleno.length) break;
      for (const s of lleno) s.hecha = true;
      faltan = faltan.filter((s) => !s.hecha);
    }
    for (let i = 0; i < dato.length; i++) tex.image.data[i] = THREE.DataUtils.toHalfFloat(dato[i]);
    tex.needsUpdate = true;
  }
  renderer.shadowMap.autoUpdate = old;
  renderer.setRenderTarget(null);
  rt.dispose();
  return { datos: tex.image.data.slice(), sondas: sondas.length, malas: sondas.length - buenas.length };
}
