// Plantas tropicales modeladas: heliconias y potos colgantes
import * as THREE from 'three';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Hoja sobre una curva: ancho según el perfil, con nervio hundido y borde ondulado
function hoja({ a, largo, ancho, alza, cae, y0, tono, x = 0, z = 0 }) {
  const nu = 6;
  const nv = 14;
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const dir = V(Math.cos(a), 0, Math.sin(a));
  const side = V(-dir.z, 0, dir.x);
  const at = (t) => V(x, y0, z).addScaledVector(dir, largo * t * (1 - 0.25 * t * alza)).add(V(0, largo * (alza * t - cae * t * t), 0));
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const t = p.getY(i) + 0.5;
    const w = (ancho / 2) * Math.sin(PI * Math.min(1, 0.03 + t * 0.97) ** 0.8) ** 0.75;
    const o = at(t).addScaledVector(side, u * w).add(V(0, Math.abs(u) * w * 0.35 + 0.012 * Math.sin(t * 34 + a) * u * u, 0));
    p.setXYZ(i, o.x, o.y, o.z);
    const k = tono * (0.62 + 0.5 * Math.abs(u)) * (0.86 + 0.14 * Math.sin(t * 60));
    col.set([0.115 * k, 0.27 * k, 0.06 * k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function tallo(pts, r, c) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r, 6);
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) col.set(c, i);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Bráctea: barquito rojo con la punta amarilla
function bractea(o, a, l, tint) {
  const g = new THREE.ConeGeometry(l * 0.2, l, 7, 5).translate(0, l / 2, 0);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / l;
    p.setX(i, p.getX(i) * 0.55);
    p.setZ(i, p.getZ(i) + 0.22 * l * t * t);
    const e = Math.max(0, t - 0.6) * 1.6;
    col.set([tint[0] + e * 0.35, tint[1] + e * 0.42, tint[2]], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.rotateX(0.95).rotateY(-a + PI / 2).translate(o.x, o.y, o.z);
  g.computeVertexNormals();
  return g;
}

/** Heliconia de `s` metros de alto; con `flores` tallos en flor */
export function heliconia(put, mat, x, y, z, s, rand, { hojas = 11, flores = 3 } = {}) {
  const add = (g) => put(g, mat, x, y, z);
  for (let i = 0; i < hojas; i++) {
    const a = i * 2.4 + rand() * 0.5;
    const h = s * (0.16 + 0.42 * rand());
    const b = V(Math.cos(a) * 0.05 * s, 0, Math.sin(a) * 0.05 * s);
    const e = V(Math.cos(a) * 0.1 * s, h, Math.sin(a) * 0.1 * s);
    add(tallo([b, b.clone().lerp(e, 0.5), e], 0.007 * s + 0.002, [0.13, 0.24, 0.06]));
    add(hoja({ a, largo: s * (0.52 + rand() * 0.22), ancho: s * (0.17 + rand() * 0.05), alza: 0.95 + rand() * 0.55, cae: 0.45 + rand() * 0.4, y0: h, x: e.x, z: e.z, tono: 0.75 + rand() * 0.55 }));
  }
  for (let i = 0; i < flores; i++) {
    const a = i * 2.1 + rand();
    const top = V(Math.cos(a) * 0.14 * s, s * (0.72 + rand() * 0.24), Math.sin(a) * 0.14 * s);
    add(tallo([V(0, 0, 0), top.clone().multiplyScalar(0.5).setY(top.y * 0.55), top], 0.006 * s + 0.002, [0.32, 0.12, 0.05]));
    const tint = i % 3 === 2 ? [0.85, 0.24, 0.02] : [0.72, 0.03, 0.03];
    for (let k = 0; k < 7; k++) add(bractea(top.clone().add(V(0, (k - 4) * 0.034 * s, 0)), a + (k % 2 ? PI : 0) + 0.3, s * (0.135 - k * 0.011), tint));
  }
}

/** Potos: guías que cuelgan con hojas acorazonadas. `hacia` = ángulo al que cae */
export function potos(put, mat, x, y, z, rand, { guias = 9, largo = 0.6, hacia = null, copa = 0.16 } = {}) {
  const leaf = (o, r, a, tilt) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(0.55, -0.25, 0.75, 0.45, 0, 1.15);
    sh.bezierCurveTo(-0.75, 0.45, -0.55, -0.25, 0, 0);
    const g = new THREE.ShapeGeometry(sh, 6);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const k = 0.75 + rand() * 0.6;
    for (let i = 0; i < p.count; i++) {
      p.setZ(i, 0.35 * p.getX(i) ** 2 - 0.12 * p.getY(i) ** 2);
      const c = k * (0.8 + 0.5 * Math.abs(p.getX(i)));
      col.set([0.2 * c, 0.36 * c, 0.055 * c], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.scale(r, r, r).rotateX(tilt).rotateY(a).translate(o.x, o.y, o.z);
    g.computeVertexNormals();
    put(g, mat, x, y, z);
  };
  for (let i = 0; i < guias * 3; i++) {
    const a = rand() * PI * 2;
    const r = copa * Math.sqrt(rand());
    leaf(V(Math.cos(a) * r, 0.03 + (copa - r) * 0.8 + rand() * 0.05, Math.sin(a) * r), 0.05 + rand() * 0.03, PI / 2 - a, 0.9 + rand() * 0.6);
  }
  for (let i = 0; i < guias; i++) {
    const a = hacia === null ? i * 2.4 : hacia + (rand() - 0.5) * 2.4;
    const l = largo * (0.35 + 0.65 * rand());
    const d = V(Math.cos(a), 0, Math.sin(a));
    const c = new THREE.CatmullRomCurve3([V(0, 0.02, 0), d.clone().multiplyScalar(copa * 0.7).setY(0.05), d.clone().multiplyScalar(copa * 1.1).setY(-l * 0.4), d.clone().multiplyScalar(copa * (1 + rand() * 0.25)).setY(-l)]);
    put(tallo(c.getPoints(8), 0.0022, [0.22, 0.3, 0.08]), mat, x, y, z);
    const n = Math.round(4 + l * 13);
    for (let k = 1; k <= n; k++) leaf(c.getPoint(0.25 + (0.75 * k) / n), 0.034 + rand() * 0.026, PI / 2 - a + (rand() - 0.5) * 2, 2.2 + rand() * 0.6);
  }
}
