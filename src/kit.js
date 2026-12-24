import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TELAS } from './catalogo.js';
import { bouquet, flowerMaterials } from './flores.js';
import { contactShadow, rng } from './textures.js';

// Unidades en metros. x: izquierda → derecha, z: fondo → frente (calle).
const H = 2.7; // alto de muro
const T = 0.16; // grosor de muro
const PI = Math.PI;

/** Piezas comunes: materiales, muros, muebles. Cada diseño las coloca a su manera. */
export function createKit({ tex }, { telas = {}, puertas = 'walnut', alto = null, zocalo = true, tablas = false } = {}) {
  const root = new THREE.Group();
  const colliders = []; // {x0,x1,z0,z1} para el modo caminar
  const buckets = new Map(); // material -> geometrías, se fusionan al final
  const rand = rng(42);

  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const M = {
    wall: std({ color: '#efeeea', normalMap: tex.plaster.normalMap, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.93 }),
    trim: std({ color: '#f7f6f3', roughness: 0.45 }),
    marble: std({ map: tex.marble.map, roughness: 0.16 }),
    wood: std({ ...tex.wood, roughness: 0.95 }),
    tile: std({ map: tex.tile.map, roughness: 0.32 }),
    walnut: std({ map: tex.walnut.map, color: '#c3b09c', roughness: 0.42 }),
    navy: std({ ...tex.linen, color: '#24386e', roughness: 0.95 }),
    navyLight: std({ ...tex.linen, color: '#2c437f', roughness: 0.95 }),
    linen: std({ ...tex.linen, color: '#f6f3ec', roughness: 0.97 }),
    greyFabric: std({ ...tex.linen, color: '#a3a7ae', roughness: 0.95 }),
    curtain: std({ ...tex.linen, color: '#f1eee7', roughness: 1, side: THREE.DoubleSide }),
    rug: std({ ...tex.rug, color: '#b9bcc2', roughness: 1 }),
    quartz: std({ color: '#f1f1ef', roughness: 0.12 }),
    black: std({ color: '#1a1b1d', roughness: 0.38 }),
    screen: std({ color: '#08090c', roughness: 0.06, metalness: 0.2 }),
    steel: std({ color: '#c9ccd0', roughness: 0.24, metalness: 1 }),
    ceramic: std({ color: '#fbfbfa', roughness: 0.08 }),
    basin: std({ color: '#d9dcdf', roughness: 0.15 }),
    mirror: std({ color: '#e8edef', roughness: 0.02, metalness: 1 }),
    glass: std({ color: '#d7e6e8', roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.05, depthWrite: false }),
    mampara: std({ color: '#cfe3e4', roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }),
    shade: std({ color: '#fff0d6', emissive: '#ffcf8a', emissiveIntensity: 1.5 }),
    lacquer: std({ color: '#f1f0ec', roughness: 0.32 }),
    // Espiga: la misma chapa, aclarada; cada duela lleva su tono en los vértices
    oak: std({ map: tex.walnut.map, color: new THREE.Color(1.8, 1.78, 1.5), roughness: 0.42, vertexColors: true }),
    terracotta: std({ ...tex.concrete, color: '#a9705f', roughness: 0.9 }),
    concrete: std({ ...tex.concrete, color: '#e4e2dc', roughness: 0.95 }),
    soil: std({ color: '#33251a', roughness: 1 }),
    red: std({ color: '#a51f26', roughness: 0.35 }),
    clothA: std({ ...tex.linen, color: '#5b6b86' }),
    clothB: std({ ...tex.linen, color: '#d8d3c8' }),
    clothC: std({ ...tex.linen, color: '#2c2f38' }),
  };
  // Telas propias, para cambiar el color de un mueble sin tocar los demás
  for (const [id, n] of Object.entries(telas)) {
    M[id] = M.navy.clone();
    M[id].color.set(TELAS[n].base);
    M[`${id}Claro`] = M.navyLight.clone();
    M[`${id}Claro`].color.set(TELAS[n].claro);
  }
  // Una pantalla por cuarto: cada lámpara se apaga por separado
  for (let i = 0; i < 4; i++) M[`shade${i}`] = M.shade.clone();
  Object.assign(M, flowerMaterials(std));
  M.walnutDoor = M[puertas];
  // En estas fotos la veta corre a lo alto de la imagen
  for (const m of [M.wood, M.walnut]) m.userData.grain = true;
  const noCast = new Set([M.glass, M.mampara, M.marble, M.wood, M.tile, M.rug, M.oak, M.terracotta, M.vaseGlass, M.water]);

  // ---------- muebles del catálogo ----------
  // Cada geometría recuerda a qué mueble pertenece; `parts` son las cajas para señalar con el puntero
  const pieces = [];
  const parts = [];
  let current = null;
  function piece(id, fn, { whole = false, luz = null } = {}) {
    const before = current;
    // La cocina se arma en dos tandas (bajos y altos) pero es un solo mueble
    current = id === 'cocina' && pieces.find((q) => q.id === id && q.lado === lado);
    if (!current) {
      current = { id, key: pieces.length, box: new THREE.Box3(), whole, luz, lado, slices: [] };
      pieces.push(current);
    }
    fn();
    if (whole) parts.push({ box: current.box, piece: current });
    current = before;
  }

  // ---------- marco: gira o refleja todo lo que se coloque dentro ----------
  let marco = null;
  let lado = 0; // 1 en la vivienda reflejada
  function dentroDe(m, fn) {
    const before = [marco, lado];
    marco = marco ? marco.clone().multiply(m) : m;
    lado = marco.determinant() < 0 ? 1 : 0;
    fn();
    [marco, lado] = before;
  }
  const girado = (x, z, ry, fn) => dentroDe(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), fn);
  const espejo = (x, fn) => dentroDe(new THREE.Matrix4().makeScale(-1, 1, 1).setPosition(2 * x, 0, 0), fn);
  const punto = (x, z) => {
    const v = new THREE.Vector3(x, 0, z);
    return marco ? v.applyMatrix4(marco) : v;
  };
  const rumbo = (ry) => {
    if (!marco) return ry;
    const d = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)).transformDirection(marco);
    return Math.atan2(-d.z, d.x);
  };
  const cruzado = () => !!marco && Math.abs(marco.elements[0]) < 0.5; // un cuarto de vuelta
  function voltea(g) {
    // Al reflejar, cada triángulo se recorre al revés
    for (const a of Object.values(g.attributes)) {
      const n = a.itemSize;
      const v = a.array;
      for (let i = 0; i < v.length; i += n * 3) for (let k = 0; k < n; k++) [v[i + n + k], v[i + 2 * n + k]] = [v[i + 2 * n + k], v[i + n + k]];
    }
  }

  // ---------- utilidades ----------
  const tmp = new THREE.Matrix4();
  function put(geo, mat, x, y, z, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    tmp.makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
    g.applyMatrix4(tmp);
    if (marco) {
      g.applyMatrix4(marco);
      if (lado) voltea(g);
    }
    if (mat.map || mat.normalMap) worldUV(g, mat.userData.grain, mat === M.walnut);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(g);
    g.computeBoundingBox();
    g.userData = { piece: current };
    current?.box.union(g.boundingBox);
    if (current ? !current.whole : mat !== M.glass) parts.push({ box: g.boundingBox, piece: current });
  }
  // UV en metros según la cara dominante: ninguna textura se estira.
  function worldUV(g, grain, shuffle) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const uv = g.attributes.uv;
    // Cada tablero sale de otra zona de la chapa
    const du = shuffle ? rand() * 1.5 : 0;
    const dv = shuffle ? rand() * 1.5 : 0;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i));
      const ay = Math.abs(n.getY(i));
      const az = Math.abs(n.getZ(i));
      let a = p.getY(i);
      let b = p.getX(i);
      if (ay >= ax && ay >= az) a = p.getZ(i);
      else if (ax >= az) b = p.getZ(i);
      if (grain) uv.setXY(i, b + du, a + dv);
      else uv.setXY(i, a, b);
    }
  }
  const box = (mat, x, y, z, w, h, d, ry = 0) =>
    put(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry);
  const soft = (mat, x, y, z, w, h, d, r = 0.06, ry = 0, rx = 0) =>
    put(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, x, y + h / 2, z, ry, rx);
  const cyl = (mat, x, y, z, r0, r1, h, seg = 20) =>
    put(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y + h / 2, z);
  const block = (px, pz, pw, pd) => {
    const { x, z } = punto(px, pz);
    const [w, d] = cruzado() ? [pd, pw] : [pw, pd];
    colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  };

  // Cojín: caja abombada, más fina hacia los bordes
  function puff(mat, x, y, z, w, h, d, ry = 0, rx = 0) {
    const raw = new THREE.BoxGeometry(1, 1, 1, 18, 18, 18);
    raw.deleteAttribute('normal');
    raw.deleteAttribute('uv');
    const g = mergeVertices(raw); // sin aristas duplicadas, el volumen queda suave
    const p = g.attributes.position;
    const s = Math.min(w, h, d);
    const thin = s === d ? 2 : s === h ? 1 : 0;
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2];
      const [a, b] = [0, 1, 2].filter((k) => k !== thin);
      // Más vértices cerca del borde, donde la curva es más cerrada
      v[a] = Math.sin((v[a] * PI) / 2);
      v[b] = Math.sin((v[b] * PI) / 2);
      const e = 0.1 + 0.9 * Math.sqrt((1 - Math.abs(v[a]) ** 3.5) * (1 - Math.abs(v[b]) ** 3.5));
      v[thin] *= e * (1 + 0.035 * Math.sin(v[a] * 5 + x) * Math.sin(v[b] * 4 + z));
      const pinch = 1 - 0.05 * (1 - Math.abs(v[a])) * Math.abs(v[b]) ** 4;
      v[b] *= pinch;
      p.setXYZ(i, (v[0] * w) / 2, (v[1] * h) / 2, (v[2] * d) / 2);
    }
    g.computeVertexNormals();
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
    put(g, mat, x, y + h / 2, z, ry, rx);
  }
  // Cortina con pliegues, a lo largo de x (dir 'x') o de z
  function curtain(dir, at, a, b, y0 = 0.03, y1 = 2.42) {
    const w = b - a;
    const g = new THREE.PlaneGeometry(w, y1 - y0, Math.round(w * 60), 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      const t = 0.75 + 0.25 * (0.5 - p.getY(i) / (y1 - y0));
      p.setZ(i, (0.042 * Math.sin(u * 42 + Math.sin(u * 7) * 1.4) + 0.012 * Math.sin(u * 19)) * t);
    }
    g.computeVertexNormals();
    const m = (a + b) / 2;
    put(g, M.curtain, dir === 'x' ? m : at, (y0 + y1) / 2, dir === 'x' ? at : m, dir === 'x' ? 0 : PI / 2);
  }
  const rod = (dir, at, a, b) =>
    put(new THREE.CylinderGeometry(0.013, 0.013, b - a, 10), M.black, dir === 'x' ? (a + b) / 2 : at, 2.45, dir === 'x' ? at : (a + b) / 2, 0, dir === 'x' ? 0 : PI / 2, dir === 'x' ? PI / 2 : 0);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadow(), transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  function ground(x, z, w, d, y = 0.012) {
    const m = new THREE.Mesh(cruzado() ? new THREE.PlaneGeometry(d * 1.6, w * 1.6) : new THREE.PlaneGeometry(w * 1.6, d * 1.6), shadowMat);
    m.rotation.x = -PI / 2;
    const at = punto(x, z);
    m.position.set(at.x, y, at.z);
    m.renderOrder = 1;
    root.add(m);
  }

  // ---------- muros con vanos ----------
  // dir 'x': muro a lo largo de x en z=at. dir 'z': a lo largo de z en x=at.
  function wall(dir, at, from, to, openings = []) {
    // Con techo inclinado, el muro sube hasta él
    const top = alto && dir === 'z' ? alto(at) : H;
    const piece = (a, b, y0, y1) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      const mid = (a + b) / 2;
      if (alto && dir === 'x' && y1 === top) {
        const g = new THREE.BoxGeometry(b - a, 1, T);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? alto(mid + p.getX(i)) : y0);
        put(g, M.wall, mid, 0, at);
      } else if (dir === 'x') box(M.wall, mid, y0, at, b - a, y1 - y0, T);
      else box(M.wall, at, y0, mid, T, y1 - y0, b - a);
      if (y0 === 0 && zocalo) {
        if (dir === 'x') box(M.trim, mid, 0, at, b - a, 0.09, T + 0.026);
        else box(M.trim, at, 0, mid, T + 0.026, 0.09, b - a);
      }
      if (y0 < 1) dir === 'x' ? block(mid, at, b - a, T) : block(at, mid, T, b - a);
    };
    let c = from;
    for (const o of [...openings].sort((p, q) => p.a - q.a)) {
      const y0 = o.y0 ?? 0;
      const y1 = o.y1 ?? 2.15;
      piece(c, o.a, 0, top);
      piece(o.a, o.b, 0, y0);
      piece(o.a, o.b, y1, top);
      if (o.win) windowFrame(dir, at, o.a, o.b, y0, y1);
      else if (o.corrediza) sliderFrame(dir, at, o, y1);
      else doorFrame(dir, at, o.a, o.b, y1);
      c = o.b;
    }
    piece(c, to, 0, top);
  }
  const along = (dir, at, mat, s, y, w, h, d) =>
    dir === 'x' ? box(mat, s, y, at, w, h, d) : box(mat, at, y, s, d, h, w);
  function windowFrame(dir, at, a, b, y0, y1) {
    const f = 0.06;
    const w = b - a;
    const m = (a + b) / 2;
    along(dir, at, M.black, m, y0, w, f, 0.2);
    along(dir, at, M.black, m, y1 - f, w, f, 0.2);
    for (const s of [a + f / 2, b - f / 2]) along(dir, at, M.black, s, y0, f, y1 - y0, 0.2);
    const n = Math.max(1, Math.round(w / 0.9));
    for (let i = 1; i < n; i++) along(dir, at, M.black, a + (w * i) / n, y0, 0.045, y1 - y0, 0.08);
    along(dir, at, M.glass, m, y0, w, y1 - y0, 0.015);
    along(dir, at, M.trim, m, y0 - 0.03, w + 0.1, 0.03, T + 0.09);
  }
  function doorFrame(dir, at, a, b, y1) {
    along(dir, at, M.walnutDoor, (a + b) / 2, y1 - 0.05, b - a, 0.05, 0.2);
    for (const s of [a + 0.025, b - 0.025]) along(dir, at, M.walnutDoor, s, 0, 0.05, y1, 0.2);
  }

  // Puerta corrediza de tres hojas: la del medio queda recogida sobre la fija
  function sliderFrame(dir, at, { a, b, abre = 1 }, y1) {
    const f = 0.055;
    along(dir, at, M.black, (a + b) / 2, y1 - f, b - a, f, 0.2);
    along(dir, at, M.black, (a + b) / 2, 0, b - a, 0.012, 0.16);
    for (const s of [a + f / 2, b - f / 2]) along(dir, at, M.black, s, 0, f, y1, 0.2);
    const w = (b - a) / 3;
    const leafAt = (i, off) => {
      const c = a + w * (i + 0.5);
      for (const s of [-1, 1]) along(dir, at + off, M.black, c + s * (w / 2 - 0.02), 0.01, 0.045, y1 - f, 0.035);
      for (const y of [0.012, y1 - f - 0.05]) along(dir, at + off, M.black, c, y, w, 0.05, 0.035);
      along(dir, at + off, M.glass, c, 0.05, w - 0.08, y1 - 0.14, 0.012);
      dir === 'x' ? block(c, at, w, 0.1) : block(at, c, 0.1, w);
    };
    const fijo = abre ? 0 : 2;
    leafAt(fijo, 0.04);
    leafAt(fijo, -0.04);
    leafAt(2 - fijo, 0.04);
  }

  const win = (a, b, y0 = 0.9, y1 = 2.15) => ({ a, b, y0, y1, win: true });
  // ---------- pisos y cielo raso ----------
  const floor = (mat, x0, x1, z0, z1, y = 0) =>
    put(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), mat, (x0 + x1) / 2, y, (z0 + z1) / 2);
  // El cielo raso solo tiene cara inferior: desde dentro cierra el espacio,
  // desde arriba desaparece y deja ver la casa como una maqueta.
  const ceilMat = std({ color: '#f6f5f1', roughness: 1, shadowSide: THREE.DoubleSide });
  const ceilings = [];
  const focos = []; // luces de techo y de pared: ver luz.js
  function ceil(rects) {
    if (alto) {
      for (const [x0, x1, z0, z1] of rects) {
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, alto(p.getX(i)) - 0.005);
        let q = g.toNonIndexed();
        if (marco) q.applyMatrix4(marco);
        if (lado) voltea(q);
        q.computeVertexNormals();
        const c = new THREE.Mesh(q, ceilMat);
        c.receiveShadow = false;
        ceilings.push(c);
        root.add(c);
      }
      return;
    }
    for (const [x0, x1, z0, z1] of rects) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), ceilMat);
      c.rotation.x = PI / 2;
      c.position.set((x0 + x1) / 2, H - 0.005, (z0 + z1) / 2);
      c.receiveShadow = false;
      ceilings.push(c);
      root.add(c);
    }
  }
  function spots(list) {
    const spot = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0d2').multiplyScalar(2.2) });
    const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.07, 20).rotateX(PI / 2), spot, list.length);
    list.forEach(([x, z], i) => mesh.setMatrixAt(i, new THREE.Matrix4().setPosition(punto(x, z).setY((alto ? alto(x) : H) - 0.014))));
    root.add(mesh);
    for (const [x, z] of list) focos.push({ ...punto(x, z), y: (alto ? alto(x) : H) - 0.03 });
  }

  // Piso en espiga: duelas a 45°, recortadas al borde de cada cuarto
  function herringbone(rects) {
    const L = 0.6;
    const W = 0.12;
    const n = 5;
    const pos = [];
    const uvs = [];
    const cols = [];
    const c45 = Math.SQRT1_2;
    const clip = (poly, axis, limit, sign) => {
      const out = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const da = (a[axis] - limit) * sign;
        const db = (b[axis] - limit) * sign;
        if (da >= 0) out.push(a);
        if (da * db < 0) out.push(a.map((v, k) => v + ((b[k] - v) * da) / (da - db)));
      });
      return out;
    };
    for (const [x0, x1, z0, z1] of rects) {
      const cs = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => [(x + z) * c45, (z - x) * c45]);
      const [u0, u1] = [Math.min(...cs.map((c) => c[0])), Math.max(...cs.map((c) => c[0]))];
      const [w0, w1] = [Math.min(...cs.map((c) => c[1])), Math.max(...cs.map((c) => c[1]))];
      for (let k = Math.floor(w0 / W) - n; k <= w1 / W + n; k++) {
        for (let m = Math.floor((u0 - k * W) / (2 * L)) - 1; m <= (u1 - k * W) / (2 * L) + 1; m++) {
          const s = k * W + 2 * L * m;
          for (const [a, b, w, h] of [[s, k * W, L, W], [s + L, (k - n + 1) * W, W, L]]) {
            const du = rand() * 1.4;
            const dv = rand() * 1.4;
            const tone = 0.8 + rand() * 0.34;
            // [x, z, u, v]: la veta sigue el largo de la duela
            let poly = [[0, 0], [w, 0], [w, h], [0, h]].map(([i, j]) => {
              const p = a + i;
              const q = b + j;
              return [(p - q) * c45, (p + q) * c45, (w > h ? j : i) + du, (w > h ? i : j) + dv];
            });
            for (const [ax, lim, sg] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) poly = clip(poly, ax, lim, sg);
            for (let t = 1; t + 1 < poly.length; t++) for (const v of [poly[0], poly[t + 1], poly[t]]) {
              pos.push(v[0], 0, v[1]);
              uvs.push(v[2], v[3]);
              cols.push(tone, tone * 0.99, tone * 0.96);
            }
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.Mesh(g, M.oak);
    m.receiveShadow = true;
    root.add(m);
    parts.push(...rects.map(([x0, x1, z0, z1]) => ({ box: new THREE.Box3(new THREE.Vector3(x0, -0.02, z0), new THREE.Vector3(x1, 0, z1)), piece: null })));
  }

  // ---------- puertas ----------
  function leaf(w) {
    const g = new THREE.Group();
    const d = new THREE.Mesh(new THREE.BoxGeometry(w, 2.08, 0.045), M.walnutDoor);
    d.position.set(w / 2, 1.05, 0);
    d.castShadow = d.receiveShadow = true;
    g.add(d);
    for (const s of [-1, 1]) {
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.022), M.steel);
      k.position.set(w - 0.12, 1.02, s * 0.055);
      g.add(k);
    }
    if (tablas) for (let i = 1; i < 7; i++) {
      const k = new THREE.Mesh(new THREE.BoxGeometry(w, 0.007, 0.047), M.black);
      k.position.set(w / 2, i * 0.3, 0);
      g.add(k);
    }
    root.add(g);
    return g;
  }
  const openDoor = (x, z, w, ry) => {
    const g = leaf(w);
    g.position.copy(punto(x, z));
    g.rotation.y = rumbo(ry);
    g.updateMatrixWorld(true);
    parts.push({ box: new THREE.Box3().setFromObject(g), piece: null });
  };

  // ---------- plantas ----------
  const indoor = [];
  const mirrors = [];
  const refleja = (x, y, z, w, h) => {
    const at = punto(x, z);
    const d = new THREE.Vector3(0, 0, 1);
    if (marco) d.transformDirection(marco);
    mirrors.push({ x: at.x, y, z: at.z, ry: Math.atan2(d.x, d.z), w, h });
  };
  function potted(x, z, size) {
    cyl(M.ceramic, x, 0, z, 0.2, 0.15, 0.4, 40);
    cyl(M.soil, x, 0.36, z, 0.185, 0.185, 0.03, 32);
    indoor.push({ ...punto(x, z), y: 0.38, s: size });
    ground(x, z, 0.45, 0.45);
    block(x, z, 0.42, 0.42);
  }
  const flores = (x, y, z, kind) => piece('florero', () => bouquet(put, M, x, y, z, kind), { whole: true });

  // ---------- muebles ----------
  const front = (x, y, z, w, h, side, mat = M.walnut) => {
    // Frente de mueble con tirador; side: 's' mira al frente, 'e' a la derecha, 'w' a la izquierda
    if (side === 's') {
      box(mat, x, y, z, w - 0.012, h - 0.012, 0.02);
      box(M.steel, x, y + h - 0.075, z + 0.02, Math.min(0.2, w * 0.5), 0.014, 0.018);
    } else {
      const o = side === 'w' ? -0.02 : 0.02;
      box(mat, x, y, z, 0.02, h - 0.012, w - 0.012);
      box(M.steel, x + o, y + h - 0.075, z, 0.018, 0.014, Math.min(0.2, w * 0.5));
    }
  };
  function sofa(x, z, w, seats, dir, tela) {
    // dir 1: mira al frente (+z); -1: mira al fondo
    const s = dir;
    soft(M[tela], x, 0.12, z, w, 0.28, 0.92, 0.06);
    soft(M[tela], x, 0.2, z - s * 0.37, w, 0.62, 0.22, 0.08);
    for (const e of [-1, 1]) soft(M[tela], x + e * (w / 2 - 0.1), 0.14, z, 0.2, 0.48, 0.92, 0.07);
    const sw = (w - 0.42) / seats;
    for (let i = 0; i < seats; i++) {
      const cx = x - (w - 0.42) / 2 + sw * (i + 0.5);
      puff(M[`${tela}Claro`], cx, 0.36, z + s * 0.08, sw - 0.008, 0.2, 0.74);
      puff(M[`${tela}Claro`], cx, 0.5, z - s * 0.2, sw - 0.02, 0.44, 0.24, 0, -s * 0.16);
    }
    for (const e of [-1, 1]) puff(e > 0 ? M.greyFabric : M.linen, x + e * (w / 2 - 0.4), 0.54, z - s * 0.03, 0.44, 0.42, 0.18, e * -0.25 * s, -s * 0.3);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(M.black, x + a * (w / 2 - 0.12), 0, z + b * 0.36, 0.05, 0.13, 0.05);
    ground(x, z, w, 0.95, 0.022);
    block(x, z, w, 0.95);
  }

  // dir: ángulo hacia donde salen los pies de la cama desde la cabecera
  function bed(x, z, dir, luz, { ancho = 1.7, tela = 'cama', id = 'cama', noches = [-1.18, 1.18], mat = M.walnut } = {}) {
    // (x,z) = centro de la cabecera, pegada al muro
    const c = Math.cos(dir);
    const s = Math.sin(dir);
    // local: u = a lo largo de la cama, v = a lo ancho
    const at = (u, v) => [x + u * c - v * s, z + u * s + v * c];
    const q = -dir;
    const p = (mat, u, v, y, lu, h, lv, r) => {
      const [px, pz] = at(u, v);
      soft(mat, px, y, pz, lu, h, lv, r, q);
    };
    // Edredón: cae por los lados y tiene arrugas
    function duvet(mat, u0, u1, wide, top) {
      const nu = Math.round((u1 - u0) * 44);
      const nv = 70;
      const g = new THREE.PlaneGeometry(1, 1, nu, nv);
      const q2 = g.attributes.position;
      const seed = x * 3 + z;
      for (let i = 0; i < q2.count; i++) {
        // Pasado el colchón, la tela dobla y cae también por los pies
        const run = u0 + (q2.getX(i) + 0.5) * (u1 - u0);
        const foot = Math.max(0, run - 2.1);
        const u = run - foot + 0.035 * Math.min(1, foot * 12) + 0.008 * Math.sin(q2.getY(i) * 44) * Math.min(1, foot * 8);
        const t = q2.getY(i) * 2;
        const arc = Math.abs(t) * (wide / 2 + 0.3);
        const over = Math.max(0, arc - wide / 2);
        const side = Math.sign(t) * (Math.min(arc, wide / 2) + 0.035 * Math.min(1, over * 12) + over * 0.06);
        const wrinkle = 0.011 * Math.sin(u * 9 + side * 5 + seed) * Math.sin(side * 8 - u * 3)
          + 0.006 * Math.sin(u * 23 - side * 14 + seed) + 0.004 * Math.sin(u * 6 + side * 31);
        const hang = over > 0 ? 0.012 * Math.sin(u * 27 + seed) * Math.min(1, over * 8) : 0;
        const round = 0.03 * Math.max(0, Math.abs(side) / (wide / 2) - 0.8) * 5;
        const [px, pz] = at(u, side + hang * Math.sign(t));
        q2.setXYZ(i, px, top - Math.max(over, foot) * 0.98 - round + (over > 0.03 || foot > 0.03 ? 0 : wrinkle), pz);
      }
      g.computeVertexNormals();
      const nrm = g.attributes.normal;
      if (nrm.getY(Math.floor(q2.count / 2)) < 0) {
        const ix = g.index.array;
        for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
        g.computeVertexNormals();
      }
      put(g, mat, 0, 0, 0);
    }
    piece(id, () => {
    p(mat, 0.04, 0, 0, 0.07, 1.15, ancho + 0.2, 0.02);
    p(mat, 1.08, 0, 0.1, 2.05, 0.2, ancho, 0.02);
    p(M.linen, 1.08, 0, 0.28, 2.0, 0.24, ancho - 0.06, 0.08);
    duvet(M[tela], 0.72, 2.4, ancho - 0.04, 0.575);
    duvet(M.linen, 0.56, 0.86, ancho - 0.03, 0.592);
    for (const v of ancho < 1.2 ? [0] : [-0.235 * ancho, 0.235 * ancho]) {
      const [ax, az] = at(0.3, v);
      puff(M.linen, ax, 0.5, az, 0.46, 0.2, 0.72, q, 0);
      const [cx, cz] = at(0.44, v * 0.9);
      puff(M[`${tela}Claro`], cx, 0.6, cz, 0.36, 0.16, 0.5, q, 0);
    }
    });
    const [bx, bz] = at(1.08, 0);
    const swap = Math.abs(s) > 0.5;
    ground(bx, bz, swap ? ancho + 0.1 : 2.1, swap ? 2.1 : ancho + 0.1, 0.024);
    block(bx, bz, swap ? ancho + 0.05 : 2.15, swap ? 2.15 : ancho + 0.05);
    for (const v of noches) {
      const [nx, nz] = at(0.24, v);
      piece('mesa-noche', () => {
        p(mat, 0.24, v, 0.08, 0.4, 0.42, 0.42, 0.015);
        // Dos cajones con tirador, hacia los pies de la cama
        for (const y of [0.1, 0.3]) {
          p(mat, 0.445, v, y, 0.018, 0.186, 0.396, 0.004);
          p(M.steel, 0.465, v, y + 0.125, 0.022, 0.012, 0.13, 0.004);
        }
        for (const a of [0.08, 0.4]) for (const b of [-0.17, 0.17]) p(M.black, a, v + b, 0, 0.03, 0.09, 0.03, 0.004);
      });
      piece('lampara', () => {
      cyl(M.black, nx, 0.5, nz, 0.07, 0.07, 0.015);
      cyl(M.steel, nx, 0.5, nz, 0.012, 0.012, 0.22, 8);
      cyl(M[`shade${luz}`], nx, 0.7, nz, 0.09, 0.13, 0.19, 24);
      }, { luz });
      ground(nx, nz, 0.42, 0.42);
      block(nx, nz, 0.42, 0.42);
    }
  }
  function wardrobe(z0, z1, x = 5.96, s = 1, mat = M.walnut) {
    // s: 1 abre hacia la derecha, -1 hacia la izquierda
    const d = 0.54;
    const m = (z0 + z1) / 2;
    const w = z1 - z0;
    box(mat, x - s * (d / 2 - 0.02), 0, m, 0.03, 2.25, w);
    for (const y of [0, 0.42, 1.88, 2.22]) box(mat, x, y, m, d, 0.03, w);
    const n = 2;
    for (let i = 0; i <= n; i++) box(mat, x, 0, z0 + (w * i) / n, d, 2.25, 0.03);
    box(M.steel, x, 1.76, m, 0.025, 0.025, w);
    const cloth = [M.clothA, M.clothB, M.clothC, M.navy, M.linen];
    for (let z = z0 + 0.12; z < z1 - 0.1; z += 0.085) {
      if (Math.abs(z - m) < 0.07) continue;
      const h = 0.75 + rand() * 0.4;
      box(cloth[Math.floor(rand() * 5)], x + s * 0.02, 1.73 - h, z, 0.4, h, 0.045);
    }
    for (let i = 0; i < 4; i++) {
      const z = z0 + (w * (i + 0.5)) / 4;
      soft(cloth[(i * 2) % 5], x + s * 0.02, 0.03, z, 0.36, 0.26, w / 4 - 0.12, 0.03);
      soft(cloth[(i * 3 + 1) % 5], x + s * 0.02, 1.91, z, 0.36, 0.2, w / 4 - 0.14, 0.04);
    }
    block(x, m, d, w);
    ground(x, m, d, w);
  }
  const rugAt = (x, z, w, d) => piece('alfombra-cuarto', () => box(M.rug, x, 0, z, w, 0.018, d));

  function toilet(x, z) {
    soft(M.ceramic, x, 0.36, z + 0.1, 0.38, 0.4, 0.18, 0.04);
    cyl(M.ceramic, x, 0, z + 0.36, 0.15, 0.12, 0.36, 24);
    put(new THREE.CylinderGeometry(0.2, 0.16, 0.12, 28).scale(1, 1, 1.25), M.ceramic, x, 0.37, z + 0.42);
    put(new THREE.CylinderGeometry(0.205, 0.205, 0.03, 28).scale(1, 1, 1.25), M.trim, x, 0.445, z + 0.42);
    ground(x, z + 0.3, 0.4, 0.6);
    block(x, z + 0.35, 0.42, 0.7);
  }
  function vanity(x, z, w, mat = M.walnut) {
  piece('lavamanos', () => {
    box(mat, x, 0.32, z + 0.24, w, 0.5, 0.46);
    for (const s of [-1, 1]) front(x + (s * w) / 4, 0.33, z + 0.48, w / 2, 0.48, 's', mat);
    box(M.quartz, x, 0.82, z + 0.25, w + 0.03, 0.04, 0.5);
    cyl(M.ceramic, x, 0.86, z + 0.27, 0.2, 0.15, 0.11, 30);
    cyl(M.basin, x, 0.955, z + 0.27, 0.17, 0.17, 0.018, 30);
    cyl(M.steel, x, 0.86, z + 0.06, 0.014, 0.014, 0.24, 10);
    box(M.steel, x, 1.09, z + 0.12, 0.022, 0.018, 0.13);
  });
  piece('espejo', () => {
    box(M.black, x, 1.2, z + 0.012, w * 0.86, 0.86, 0.02);
    box(M.mirror, x, 1.22, z + 0.02, w * 0.82, 0.82, 0.02);
    refleja(x, 1.63, z + 0.033, w * 0.82, 0.82);
    box(M.shade, x, 2.12, z + 0.05, w * 0.6, 0.04, 0.05);
  });
    ground(x, z + 0.25, w, 0.5);
    block(x, z + 0.25, w, 0.5);
  }
  function shower(x0, x1, z0, z1, glassX) {
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    box(M.ceramic, x, 0, z, x1 - x0, 0.05, z1 - z0);
    box(M.mampara, glassX, 0.05, z0 + (z1 - z0) * 0.32, 0.012, 1.95, (z1 - z0) * 0.64);
    box(M.steel, glassX, 2.0, z, 0.03, 0.03, z1 - z0);
    box(M.steel, glassX, 0.05, z0 + (z1 - z0) * 0.64, 0.025, 1.95, 0.025);
    cyl(M.steel, x, 0.95, z0 + 0.05, 0.012, 0.012, 1.15, 10);
    box(M.steel, x, 2.08, z0 + 0.2, 0.02, 0.02, 0.32);
    cyl(M.steel, x, 2.05, z0 + 0.34, 0.11, 0.11, 0.02, 28);
    block(x, z, x1 - x0, z1 - z0);
  }

  // ---------- fusión por material ----------
  // ---------- instalación eléctrica: mismas posiciones que en los planos ----------
  function electrica(e) {
    // Caja pegada al muro: w a lo largo, h alto, d saliente; `o` desplaza a lo largo
    const plate = (mat, p, y, w, h, d, o = 0, off = 0) => {
      const [nx, nz] = p.n;
      box(mat, p.x + nx * (d / 2 + off) - nz * o, y - h / 2, p.z + nz * (d / 2 + off) + nx * o, nx ? d : w, h, nx ? w : d);
    };
    for (const t of e.tomas) {
      if (t.t === 'ac') {
        // Condensadora afuera y evaporadora en la cara interior del mismo muro
        const lejos = t.h > 2.25; // la salida ya es la de la evaporadora: la condensadora va en otro sitio
        if (!lejos) {
          plate(M.lacquer, t, 0.34, 0.8, 0.56, 0.3, 0, 0.12);
          plate(M.black, t, 0.34, 0.44, 0.44, 0.01, -0.12, 0.42);
        }
        const inside = lejos ? t : { x: t.x - t.n[0] * T, z: t.z - t.n[1] * T, n: [-t.n[0], -t.n[1]] };
        plate(M.lacquer, inside, 2.32, 0.85, 0.28, 0.2);
        plate(M.black, inside, 2.2, 0.76, 0.02, 0.012, 0, 0.2);
        if (!lejos) block(t.x + t.n[0] * 0.25, t.z + t.n[1] * 0.25, t.n[0] ? 0.4 : 0.8, t.n[0] ? 0.8 : 0.4);
      } else if (t.t === 'ca') {
        cyl(M.lacquer, t.x + t.n[0] * 0.32, 0.1, t.z + t.n[1] * 0.32, 0.25, 0.25, 1.25, 32);
        block(t.x + t.n[0] * 0.3, t.z + t.n[1] * 0.3, 0.55, 0.55);
      } else if (t.t === 'piso') {
        cyl(M.steel, t.x, 0.941, t.z, 0.045, 0.045, 0.004, 24);
      } else {
        const flat = t.h > 1 && t.h < 1.08; // sobre encimera van acostadas
        const [w, h] = flat ? [0.115, 0.072] : [0.072, 0.115];
        const d = t.t === 'wp' ? 0.035 : flat ? 0.032 : 0.008; // sobresale del salpicadero
        plate(t.t === 'wp' ? M.steel : M.lacquer, t, t.h, w, h, d);
        if (t.t !== 'wp') for (const k of [-0.024, 0.024]) plate(M.black, t, t.h + (flat ? 0 : k), 0.014, 0.012, 0.002, flat ? k : 0, d);
      }
    }
    for (const s of e.apagadores) {
      const n = s.g.length;
      plate(M.lacquer, s, 1.2, 0.03 + 0.046 * n, 0.115, 0.008);
      s.g.forEach((_, i) => plate(M.linen, s, 1.2, 0.03, 0.062, 0.006, (i - (n - 1) / 2) * 0.046, 0.008));
    }
    // Tablero, medidor, corte principal y mástil de la acometida
    const tab = { ...e.tab, n: e.normalT };
    plate(M.lacquer, tab, 1.5, 0.38, 0.8, 0.025);
    plate(M.trim, tab, 1.5, 0.32, 0.72, 0.008, 0, 0.025);
    plate(M.black, tab, 1.5, 0.02, 0.06, 0.008, 0.13, 0.033);
    const med = { ...e.med, n: e.normalM };
    plate(M.steel, med, 1.62, 0.26, 0.42, 0.11);
    put(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 28).rotateX(PI / 2), M.glass, med.x + med.n[0] * 0.15, 1.68, med.z + med.n[1] * 0.15, med.n[0] ? PI / 2 : 0);
    plate(M.steel, med, 1.6, 0.2, 0.4, 0.1, med.n[0] ? -0.34 : 0.34);
    cyl(M.steel, med.x + med.n[0] * 0.05, 1.83, med.z + med.n[1] * 0.05, 0.022, 0.022, 1.95, 14);
    put(new THREE.SphereGeometry(0.055, 16, 12), M.steel, med.x + med.n[0] * 0.07, 3.8, med.z + med.n[1] * 0.07);
  }

  // ---------- agua y drenaje: tapas, medidor y grifos donde los marcan los planos ----------
  // `suelo(z)`: nivel del terreno o del pavimento
  function sanitaria(h, suelo = () => -0.13) {
    const tapa = (x, z, w, d) => {
      const y = suelo(z);
      box(M.concrete, x, y - 0.02, z, w + 0.1, 0.03, d + 0.1);
      box(M.trim, x, y - 0.02, z, w, 0.036, d);
    };
    for (const n of h.cajas) {
      const y = suelo(n.z);
      if (n.t === 'TR') { cyl(M.steel, n.x, 0, n.z, 0.06, 0.06, 0.004, 28); continue; }
      tapa(n.x, n.z, 0.58, n.t === 'TG' ? 0.42 : 0.58);
      for (const s of n.t === 'TG' ? [-0.14, 0.14] : [0]) box(M.steel, n.x + s, y + 0.016, n.z, 0.12, 0.008, 0.02);
    }
    const { M: med, V } = h.fria;
    tapa(med.x, med.z, 0.42, 0.26);
    box(M.black, med.x, suelo(med.z) + 0.016, med.z, 0.16, 0.004, 0.1);
    cyl(M.concrete, V.x, suelo(V.z) - 0.02, V.z, 0.1, 0.1, 0.03, 28);
    cyl(M.black, V.x, suelo(V.z), V.z, 0.07, 0.07, 0.014, 28);
    for (const g of h.grifos) {
      const [nx, nz] = g.n;
      const at = (d) => [g.x + nx * d, g.z + nz * d];
      const giro = nx ? PI / 2 : 0;
      put(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 24).rotateX(PI / 2), M.steel, at(0.006)[0], 0.6, at(0.006)[1], giro);
      put(new THREE.CylinderGeometry(0.013, 0.013, 0.1, 14).rotateX(PI / 2), M.steel, at(0.05)[0], 0.6, at(0.05)[1], giro);
      cyl(M.steel, ...[at(0.095)[0], 0.545, at(0.095)[1]], 0.014, 0.014, 0.065, 14);
      cyl(M.steel, ...[at(0.06)[0], 0.61, at(0.06)[1]], 0.006, 0.006, 0.035, 10);
      cyl(M.red, ...[at(0.06)[0], 0.645, at(0.06)[1]], 0.028, 0.028, 0.01, 20);
    }
  }

  function finish() {
    for (const [mat, list] of buckets) {
      // Lo de cada mueble queda seguido: se puede dibujar solo, sin duplicar datos
      const key = (g) => g.userData.piece?.key ?? -1;
      list.sort((a, b) => key(a) - key(b));
      const merged = mergeGeometries(list, false);
      let start = 0;
      for (const g of list) {
        const n = g.attributes.position.count;
        const own = g.userData.piece?.slices;
        if (own) {
          const tail = own.at(-1);
          if (tail?.mat === mat) tail.count += n;
          else own.push({ mat, geo: merged, start, count: n });
        }
        start += n;
      }
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = !noCast.has(mat);
      mesh.receiveShadow = mat !== M.glass;
      if (mat === M.glass) mesh.renderOrder = 3;
      root.add(mesh);
      for (const g of list) g.dispose();
    }
    return { pieces, parts, M, shadowMat, root, colliders, ceilings, indoor, mirrors, focos, materials: Object.values(M).filter((m) => m.isMeshStandardMaterial).concat(ceilMat) };
  }

  return { root, M, H, T, std, rand, piece, put, box, soft, cyl, block, puff, curtain, rod, ground, wall, win, floor, herringbone, ceil, spots, focos, ceilings, girado, espejo, punto, refleja, along, leaf, openDoor, potted, flores, front, sofa, bed, wardrobe, rugAt, toilet, vanity, shower, electrica, sanitaria, finish };
}
