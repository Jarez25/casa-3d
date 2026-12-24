import * as THREE from 'three';
import { rng } from './textures.js';

const PI = Math.PI;
const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Pétalos y hojas comparten material (el color va en los vértices): cada variante alarga el arranque
export function flowerMaterials(std) {
  return {
    petal: std({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }),
    stem: std({ color: '#55773a', roughness: 0.6 }),
    stoneware: std({ color: '#e6dfd2', roughness: 0.72 }),
    glaze: std({ color: '#1d3262', roughness: 0.14 }),
    vaseGlass: std({ color: '#dcebea', roughness: 0.03, transparent: true, opacity: 0.24, depthWrite: false }),
    water: std({ color: '#b7d0c8', roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false }),
  };
}

function paint(g, color) {
  const c = new THREE.Color(color);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

// Perfil torneado; `ribs` lo acanala
function vase(points, ribs = 0) {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  const g = new THREE.LatheGeometry(curve.getPoints(44), ribs ? ribs * 6 : 48);
  if (ribs) {
    const p = g.attributes.position;
    const top = Math.max(...points.map((q) => q[1]));
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const y = p.getY(i) / top;
      const k = 1 + 0.03 * Math.cos(a * ribs) * smooth(0.02, 0.15, y) * (1 - smooth(0.7, 0.86, y));
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
  }
  return g;
}

// Un pétalo: lámina curva alrededor del eje de la flor
function petal({ a, r, h, open, half, tip, cup }, from, to) {
  const g = new THREE.PlaneGeometry(2, 1, 6, 7);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i);
    const v = p.getY(i) + 0.5;
    const w = Math.sin(PI * (0.16 + (tip ? 0.8 : 0.6) * v)) ** (tip ? 0.8 : 0.55);
    const ang = a + u * half * w;
    const rad = r * Math.sin(PI * (0.1 + cup * v)) + open * h * v * v + 0.06 * r * u * u;
    p.setXYZ(i, Math.cos(ang) * rad, h * (v - 0.14 * u * u * v), Math.sin(ang) * rad);
    c.copy(from).lerp(to, smooth(0, 0.65, v)).multiplyScalar(1 - 0.1 * Math.abs(Math.sin(u * 9)) * (1 - v));
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function flower(kind, tint, size, rand) {
  const from = new THREE.Color(kind === 'tulip' ? '#dfe3b4' : '#e9dcae');
  const to = new THREE.Color(tint).offsetHSL((rand() - 0.5) * 0.015, 0, (rand() - 0.5) * 0.05);
  const out = [];
  const spin = rand() * 6.3;
  if (kind === 'tulip') {
    for (let L = 0; L < 2; L++) for (let i = 0; i < 3; i++) {
      out.push(petal({ a: spin + (i / 3) * PI * 2 + L * 1.05, r: 0.0205 + L * 0.002, h: 0.054 - L * 0.002, open: 0.02 + L * 0.07 + rand() * 0.05, half: 0.98, tip: true, cup: 0.62 }, from, to));
    }
  } else {
    for (let L = 0; L < 6; L++) {
      const n = 3 + L;
      for (let i = 0; i < n; i++) {
        out.push(petal({ a: spin + (i / n) * PI * 2 + L * 0.7 + rand() * 0.2, r: 0.007 + L * 0.0052, h: 0.029 - L * 0.0016, open: 0.02 + L * L * 0.024 + rand() * 0.05, half: 0.75 - L * 0.03, tip: false, cup: 0.6 - L * 0.02 }, from, to));
      }
    }
  }
  for (const g of out) g.scale(size, size, size);
  return out;
}

const KINDS = {
  // Cerámica acanalada con ranúnculos y eucalipto
  comedor: {
    vase: [[0.001, 0], [0.042, 0], [0.05, 0.008], [0.072, 0.075], [0.062, 0.15], [0.034, 0.195], [0.04, 0.225], [0.036, 0.226], [0.028, 0.19], [0.03, 0.16]],
    ribs: 22, mat: 'stoneware', neck: 0.21, spread: 0.115, rise: 0.135, heads: 11, kind: 'rose', tints: ['#f6efe6', '#e8a3b4', '#f6efe6', '#d9748f'], size: 1.15, sprigs: 7, blades: 0,
  },
  // Vidrio con agua y tulipanes
  isla: {
    vase: [[0.001, 0.004], [0.05, 0.004], [0.054, 0.012], [0.05, 0.1], [0.06, 0.2], [0.058, 0.2], [0.048, 0.1], [0.05, 0.016], [0.001, 0.014]],
    ribs: 0, mat: 'vaseGlass', neck: 0.19, spread: 0.13, rise: 0.15, heads: 11, kind: 'tulip', tints: ['#e27a9b', '#f4ece2', '#cf4f78'], size: 1.1, sprigs: 0, blades: 9, water: true,
  },
  // Florero bajo esmaltado
  sala: {
    vase: [[0.001, 0], [0.03, 0], [0.04, 0.006], [0.062, 0.045], [0.048, 0.088], [0.02, 0.11], [0.024, 0.128], [0.021, 0.129], [0.015, 0.108], [0.016, 0.09]],
    ribs: 0, mat: 'glaze', neck: 0.12, spread: 0.075, rise: 0.105, heads: 5, kind: 'rose', tints: ['#f6efe6', '#f1d3c9'], size: 0.95, sprigs: 4, blades: 0,
  },
};

/** Coloca un ramo con su florero; `put` y `M` son los de la casa */
export function bouquet(put, M, x, y, z, kindName) {
  const K = KINDS[kindName];
  const rand = rng(kindName.length * 31 + 7);
  put(vase(K.vase, K.ribs), M[K.mat], x, y, z);
  if (K.water) put(new THREE.CylinderGeometry(0.047, 0.048, 0.105, 40), M.water, x, y + 0.07, z);

  const curveTo = (end, base = 0.02) => {
    const start = V(-end.x * 0.22, base, -end.z * 0.22);
    const neck = V(end.x * 0.16, K.neck, end.z * 0.16);
    // Bézier cuadrática que pasa por la boca del florero
    const mid = neck.multiplyScalar(2).addScaledVector(start, -0.5).addScaledVector(end, -0.5);
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  };
  const stem = (c, r) => put(new THREE.TubeGeometry(c, 12, r, 6), M.stem, x, y, z);
  const q = new THREE.Quaternion();

  for (let i = 0; i < K.heads; i++) {
    const a = i * 2.4 + rand() * 0.3;
    const t = Math.sqrt((i + 0.2) / K.heads);
    const end = V(Math.cos(a) * K.spread * t, K.neck + K.rise * (1 - 0.55 * t * t) + rand() * 0.018, Math.sin(a) * K.spread * t);
    const c = curveTo(end);
    stem(c, 0.0021);
    q.setFromUnitVectors(UP, c.getTangent(1).lerp(V(Math.cos(a) * t, 0.75, Math.sin(a) * t).normalize(), 0.6).normalize());
    for (const g of flower(K.kind, K.tints[i % K.tints.length], K.size * (0.88 + rand() * 0.24), rand)) {
      g.applyQuaternion(q);
      put(g, M.petal, x + end.x, y + end.y, z + end.z);
    }
  }

  for (let i = 0; i < K.sprigs; i++) {
    const a = i * (PI * 2 / K.sprigs) + rand() * 0.5;
    const s = K.spread * (1.15 + rand() * 0.35);
    const c = curveTo(V(Math.cos(a) * s, K.neck + K.rise * (0.45 + rand() * 0.75), Math.sin(a) * s));
    stem(c, 0.0014);
    for (let k = 0; k < 9; k++) {
      const at = 0.55 + (k / 8) * 0.45;
      const size = 0.0155 * (1.15 - 0.55 * (k / 8));
      const dir = c.getTangent(at);
      for (const side of [-1, 1]) {
        const g = new THREE.CircleGeometry(size, 12).translate(0, size, 0);
        const p = g.attributes.position;
        for (let j = 0; j < p.count; j++) p.setZ(j, 14 * p.getX(j) ** 2);
        g.computeVertexNormals();
        const out = V(side, 0, 0).applyAxisAngle(UP, k * 1.4 + rand() * 0.4).addScaledVector(dir, 0.55).normalize();
        g.applyQuaternion(q.setFromUnitVectors(UP, out));
        const o = c.getPoint(at);
        put(paint(g, '#7f9a86'), M.petal, x + o.x, y + o.y, z + o.z);
      }
    }
  }

  // Hojas largas de tulipán: cintas que salen y caen
  for (let i = 0; i < K.blades; i++) {
    const a = i * 2.4 + 1 + rand() * 0.4;
    const s = K.spread * (0.75 + rand() * 0.6);
    const c = curveTo(V(Math.cos(a) * s, K.neck + K.rise * (0.1 + rand() * 0.55), Math.sin(a) * s), 0.06);
    const side = V(-Math.sin(a), 0, Math.cos(a));
    const g = new THREE.PlaneGeometry(2, 1, 4, 14);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j);
      const v = p.getY(j) + 0.5;
      const w = 0.0125 * Math.sin(PI * (0.12 + 0.88 * v)) ** 0.7;
      const o = c.getPoint(v).addScaledVector(side, u * w);
      p.setXYZ(j, o.x - Math.cos(a) * u * u * w * 0.5, o.y + u * u * w * 0.5, o.z - Math.sin(a) * u * u * w * 0.5);
    }
    g.computeVertexNormals();
    put(paint(g, '#4d7a3c'), M.petal, x, y, z);
  }
}
