// Escenarios: el lugar (bosque, playa, ciudad) y la hora (día, atardecer, noche)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './textures.js';

const PI = Math.PI;
const Y = -0.13;

export const LUGARES = [['bosque', 'Bosque'], ['playa', 'Playa'], ['ciudad', 'Ciudad']];
export const HORAS = [['dia', 'Día'], ['atardecer', 'Atardecer'], ['noche', 'Noche']];

// sol: posición respecto a la casa. lampara: cuánto alumbran las luces interiores.
export const LUZ = {
  dia: {
    sol: [-15, 15, 13], color: '#ffedd0', fuerza: 5, relleno: 0.3, ambiente: 1.1, foto: true, niebla: '#a9bcc4', bruma: '#a8c0b4', fuera: 1, dentro: 1.75, lampara: 0.6, foco: 1.5, calido: '#ffe3c0', cielo: 3.5,
    tinte: [1, 1, 1], bajo: [0.62, 0.76, 0.88], alto: [0.13, 0.31, 0.66], nube: [0.95, 0.95, 0.95], panza: [0.72, 0.77, 0.84], disco: [6, 5.4, 4.4], noche: 0,
  },
  atardecer: {
    sol: [-21, 6.2, 9.5], color: '#ffac6c', fuerza: 4.4, relleno: 0.12, ambiente: 0.85, niebla: '#b98a72', bruma: '#d79a78', fuera: 1.08, dentro: 1.6, lampara: 1.2, foco: 3.4, calido: '#ffd9a8', cielo: 2.2,
    tinte: [1.02, 0.66, 0.46], bajo: [1.25, 0.56, 0.24], alto: [0.16, 0.2, 0.46], nube: [1.35, 0.62, 0.42], panza: [0.42, 0.26, 0.36], disco: [14, 6.5, 2.2], noche: 0.35,
  },
  noche: {
    sol: [-11, 17, 13], color: '#9fbaff', fuerza: 0.55, relleno: 0.02, ambiente: 1, niebla: '#0d1626', bruma: '#141f33', fuera: 1.55, dentro: 1.35, lampara: 2, foco: 5, calido: '#ffd9a8', cielo: 1.5,
    tinte: [0.05, 0.075, 0.12], bajo: [0.028, 0.045, 0.085], alto: [0.006, 0.011, 0.03], nube: [0.05, 0.065, 0.1], panza: [0.02, 0.028, 0.05], disco: [2.2, 2.4, 2.8], noche: 1,
  },
};

const NOISE = /* glsl */ `
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }`;

/** Cielo y valores de luz que comparten todos los materiales propios */
export function createSky() {
  const u = (v) => ({ value: v });
  const sky = {
    time: u(0), haze: u(new THREE.Color()), tint: u(new THREE.Color()), low: u(new THREE.Color()), high: u(new THREE.Color()), cloud: u(new THREE.Color()),
    belly: u(new THREE.Color()), disc: u(new THREE.Color()), sunDir: u(new THREE.Vector3(0, 1, 0)), night: u(0),
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { time: sky.time, low: sky.low, high: sky.high, cloud: sky.cloud, belly: sky.belly, disc: sky.disc, sunDir: sky.sunDir, night: sky.night },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.); }',
    fragmentShader: /* glsl */ `
      varying vec3 d; uniform float time, night; uniform vec3 low, high, cloud, belly, disc, sunDir;
      ${NOISE}
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 c = mix(low, high, pow(y, .5));
        float s = max(dot(v, sunDir), 0.);
        c += disc * (smoothstep(.99955, .9998, s) + .02 * pow(s, 60.) + .012 * pow(s, 8.));
        if (night > .6) {
          vec3 g = v * 170., cell = floor(g);
          float star = h(cell.xy + cell.z * 17.3);
          c += step(.9965, star) * smoothstep(.55, .1, length(fract(g) - .5)) * (.4 + 1.4 * fract(star * 7919.)) * smoothstep(.02, .3, y);
        }
        vec2 q = v.xz / (y + .18) * 1.3 + time * .004;
        float k = smoothstep(.5, .82, fbm(q + fbm(q * 1.7) * .5)) * smoothstep(.02, .25, y);
        c = mix(c, mix(cloud, belly, smoothstep(.55, .95, fbm(q + .15))), k * .85);
        if (v.y < 0.) c = low * .45;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  sky.mesh = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 16), mat);
  sky.mesh.frustumCulled = false;
  sky.mesh.renderOrder = -1;
  sky.set = (hour, sol = LUZ[hour].sol) => {
    const L = LUZ[hour];
    sky.haze.value.set(L.bruma);
    sky.tint.value.setRGB(...L.tinte);
    sky.low.value.setRGB(...L.bajo);
    sky.high.value.setRGB(...L.alto);
    sky.cloud.value.setRGB(...L.nube);
    sky.belly.value.setRGB(...L.panza);
    sky.disc.value.setRGB(...L.disco);
    sky.sunDir.value.set(...sol).normalize();
    sky.night.value = L.noche;
    return L;
  };
  return sky;
}

// ---------- playa ----------
function palm(rand) {
  const trunk = [];
  const h = 5.4 + rand() * 2.4;
  const bend = 0.8 + rand() * 1.3;
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(bend * 0.1, h * 0.55, 0), new THREE.Vector3(bend, h, 0));
  const tube = new THREE.TubeGeometry(curve, 48, 0.13, 9);
  const p = tube.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const ring = Math.floor(i / 10);
    const c = curve.getPointAt(ring / 48);
    // Más gruesa abajo, con las marcas anulares de las hojas caídas
    const k = 1.35 - 0.6 * (ring / 48) + (ring % 2 ? 0.07 : 0);
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
    const t = ring % 2 ? 0.8 : 0.56;
    col.set([0.36 * t, 0.28 * t, 0.2 * t], i * 3);
  }
  tube.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tube.computeVertexNormals();
  tube.deleteAttribute('uv');
  trunk.push(tube.toNonIndexed());

  const pos = [];
  const cols = [];
  const top = curve.getPoint(1);
  const fronds = 19;
  for (let f = 0; f < fronds; f++) {
    const a = f * 2.4 + rand() * 0.3;
    const lift = 1.05 - 1.25 * (f / fronds) + rand() * 0.15;
    const len = 2.3 + rand() * 0.7;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const at = (t) => top.clone().addScaledVector(dir, len * t * (1 - 0.16 * t * t)).add(new THREE.Vector3(0, len * (lift * t - (0.62 + lift * 0.42) * t * t), 0));
    const old = f > 15 ? 1 : 0;
    const tone = 0.75 + rand() * 0.4;
    const N = 26;
    for (let i = 1; i <= N; i++) {
      const t = i / N;
      const o = at(t);
      const fwd = at(Math.min(1, t + 0.02)).sub(at(t - 0.02)).normalize();
      const l = 0.62 * Math.sin(PI * (0.14 + 0.82 * t)) ** 0.8;
      for (const s of [-1, 1]) {
        const tip = o.clone().addScaledVector(side, s * l * 0.78).addScaledVector(fwd, l * 0.55).add(new THREE.Vector3(0, -l * (0.28 + rand() * 0.25), 0));
        const mid = o.clone().lerp(tip, 0.45).add(new THREE.Vector3(0, 0.035, 0));
        const w = fwd.clone().multiplyScalar(0.03);
        const base = [0.2 * tone + old * 0.16, 0.31 * tone - old * 0.05, 0.075 * tone];
        for (const [q, k] of [[o.clone().sub(w), 0.6], [mid.clone().add(w), 0.95], [mid.clone().sub(w), 0.95], [mid.clone().sub(w), 0.95], [mid.clone().add(w), 0.95], [tip, 1.25]]) {
          pos.push(q.x, q.y, q.z);
          cols.push(base[0] * k, base[1] * k, base[2] * k);
        }
      }
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  leaves.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  // Luz pareja en la copa: normales hacia afuera del centro
  leaves.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => {
    const j = i - (i % 3);
    const v = new THREE.Vector3(pos[j] - top.x, pos[j + 1] - top.y + 1.6, pos[j + 2] - top.z).normalize();
    return v.getComponent(i % 3);
  }), 3));
  return mergeGeometries([...trunk, leaves]);
}

function beach({ site, low, sky, tex }) {
  const root = new THREE.Group();
  const rand = rng(19);
  const shore = site.fondo - 7.5;
  const line = (x) => shore + Math.sin(x * 0.11) * 1.1 + Math.sin(x * 0.047 + 1.3) * 2 - Math.abs(x - site.cx) * 0.02;

  // Arena: grano fino en textura y dunas suaves
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const img = g.createImageData(512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 226 + (rand() - 0.5) * 34 - (rand() < 0.03 ? 34 : 0);
    img.data.set([v, v * 0.965, v * 0.9, 255], i);
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const sand = new THREE.PlaneGeometry(200, 200, 160, 160).rotateX(-PI / 2).translate(site.cx, 0, site.cz);
  const p = sand.attributes.position;
  const uv = sand.attributes.uv;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const out = Math.max(0, line(x) + 3 - z); // hacia el agua, la playa baja
    const away = THREE.MathUtils.smoothstep(Math.hypot((x - site.cx) / site.rx, (z - site.cz) / site.rz), 0.9, 1.7);
    p.setY(i, Y - 0.02 - out * 0.075 + away * (out ? 0 : 0.55) * (0.5 + 0.5 * Math.sin(x * 0.23 + Math.sin(z * 0.19) * 1.7)));
    uv.setXY(i, x / 1.3, z / 1.3);
    const wet = 1 - 0.42 * THREE.MathUtils.smoothstep(out, 1.6, 3.6);
    const n = 0.95 + 0.05 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 2);
    col.set([0.74 * wet * n, 0.59 * wet * n, 0.41 * wet * n], i * 3);
  }
  sand.setAttribute('color', new THREE.BufferAttribute(col, 3));
  sand.computeVertexNormals();
  const ground = new THREE.Mesh(sand, new THREE.MeshStandardMaterial({ map, normalMap: tex.plaster.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true;
  root.add(ground);

  // Mar: turquesa en la orilla, azul al fondo, con espuma que va y viene
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(280, 130, 1, 1).rotateX(-PI / 2).translate(site.cx, Y - 0.3, shore + 6 - 65), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: sky.time, tint: sky.tint, low: sky.low, high: sky.high, disc: sky.disc, sunDir: sky.sunDir, haze: sky.haze, shore: { value: shore }, cx: { value: site.cx } },
    vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      varying vec3 w; uniform float time, shore, cx; uniform vec3 tint, low, high, disc, sunDir, haze;
      ${NOISE}
      float waves(vec2 p){ return n(p * .55 + time * vec2(.12, .34)) * .6 + n(p * 1.5 - time * vec2(.2, -.42)) * .28 + n(p * 3.9 + time * vec2(.4, .5)) * .12; }
      void main(){
        float edge = shore + sin(w.x * .11) * 1.1 + sin(w.x * .047 + 1.3) * 2. - abs(w.x - cx) * .02;
        float depth = edge - w.z + sin(time * .55 + w.x * .06) * .7 + (n(w.xz * .8 + time * .1) - .5) * 1.1;
        if (depth < -.2) discard;
        vec2 e = vec2(.09, 0.);
        float a = waves(w.xz), dist = length(cameraPosition - w);
        float amp = 1. / (1. + dist * .035);
        vec3 nn = normalize(vec3((a - waves(w.xz + e.xy)) * 1.5 * amp, 1., (a - waves(w.xz + e.yx)) * 1.5 * amp));
        vec3 view = normalize(cameraPosition - w), r = reflect(-view, nn);
        vec3 body = mix(vec3(.12, .5, .47), vec3(.012, .11, .2), smoothstep(0., 26., depth)) * tint * (.85 + a * .3);
        vec3 refl = mix(low, high, pow(max(r.y, 0.), .5));
        vec3 c = mix(body, refl, .04 + .8 * pow(1. - max(dot(view, nn), 0.), 5.));
        c += disc * .35 * pow(max(dot(r, sunDir), 0.), 220.);
        float swash = smoothstep(.9, .0, abs(depth - .35)) + .75 * smoothstep(.5, .0, abs(depth - 3.4 - sin(time * .4 + w.x * .09) * .8));
        float foam = smoothstep(.42, .78, n(w.xz * 3.2 + time * .3) * .55 + swash * .62);
        c = mix(c, vec3(.95) * (tint * .92 + .04), foam * step(.01, swash));
        c = mix(c, haze, 1. - exp(-max(0., dist - 30.) * .008));
        gl_FragColor = vec4(c, mix(smoothstep(-.2, 3.5, depth) * .75 + .2, 1., foam));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sea.renderOrder = 1;
  root.add(sea);

  // Palmeras a los lados y detrás, sin tapar las cámaras
  const spots = [];
  for (let t = 0; spots.length < (low ? 26 : 46) && t < 4000; t++) {
    const x = site.cx + (rand() - 0.5) * 100;
    const z = shore + 4.5 + rand() * 62;
    const e = Math.hypot((x - site.cx) / (site.rx * 0.82), (z - site.cz) / (site.rz * 0.82));
    if (e < 1 || site.despejado(x, z) || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 3.4)) continue;
    spots.push([x, z]);
  }
  // Tres siempre visibles junto a la casa
  spots.push([site.cx - site.rx * 0.45, site.fondo - 3.4], [site.cx + site.rx * 0.36, site.fondo - 3.6], [site.cx + site.rx * 0.8, site.fondo + 2]);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = sky.time;
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float sway = smoothstep(2., 8., position.y);
      transformed.xz += sway * (.1 * sin(time * .8 + instanceMatrix[3].x) + .03 * sin(time * 2.6 + position.x * 3.)) * vec2(1., .6);`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  const o = new THREE.Object3D();
  for (let k = 0; k < 3; k++) {
    const list = spots.filter((_, i) => i % 3 === k);
    const m = new THREE.InstancedMesh(palm(rand), mat, list.length);
    list.forEach(([x, z], i) => {
      o.position.set(x, Y, z);
      o.rotation.set(0, rand() * PI * 2, 0);
      o.scale.setScalar(0.8 + rand() * 0.45);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.castShadow = m.receiveShadow = true;
    m.computeBoundingSphere();
    root.add(m);
  }
  return root;
}

// ---------- ciudad ----------
function city({ site, low, sky, tex }) {
  const root = new THREE.Group();
  const rand = rng(53);
  const flat = (mat, x0, x1, z0, z1, y) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, Y + y, (z0 + z1) / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i), p.getZ(i));
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    root.add(m);
  };
  const asphalt = new THREE.MeshStandardMaterial({ ...tex.concrete, color: '#54575c', roughness: 0.92 });
  const walk = new THREE.MeshStandardMaterial({ ...tex.concrete, color: '#c9c7c1', roughness: 0.95 });
  const paint = new THREE.MeshStandardMaterial({ color: '#e6e3d8', roughness: 0.8 });
  const [bx0, bx1] = [site.cx - site.rx - 9, site.cx + site.rx + 9];
  const back = site.fondo - 6;
  const near = site.frente + 13;
  const R = 105;
  // Manzana: aceras y calles alrededor del lote
  flat(asphalt, site.cx - R, site.cx + R, site.cz - R, back - 3, 0.02);
  flat(asphalt, site.cx - R, site.cx + R, near + 3, site.cz + R, 0.02);
  flat(asphalt, site.cx - R, bx0 - 3, back - 3, near + 3, 0.02);
  flat(asphalt, bx1 + 3, site.cx + R, back - 3, near + 3, 0.02);
  flat(walk, bx0 - 3, bx1 + 3, back - 3, back, 0.1);
  flat(walk, bx0 - 3, bx1 + 3, near, near + 3, 0.1);
  flat(walk, bx0 - 3, bx0, back, near, 0.1);
  flat(walk, bx1, bx1 + 3, back, near, 0.1);
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 0.16).rotateX(-PI / 2), paint, 120);
  const o = new THREE.Object3D();
  for (let i = 0; i < 120; i++) {
    o.position.set(site.cx + ((i % 60) - 30) * 4.6, Y + 0.035, i < 60 ? back - 7.4 : near + 7.4);
    o.updateMatrix();
    dash.setMatrixAt(i, o.matrix);
  }
  dash.computeBoundingSphere();
  root.add(dash);

  // Edificios: ventanas dibujadas en el sombreador; de noche se encienden
  const lots = [];
  const step = 15;
  for (let x = -R; x <= R; x += step) for (let z = -R; z <= R; z += step) {
    const wx = site.cx + x;
    const wz = site.cz + z;
    const behind = wz < back - 19;
    const sides = wx < bx0 - 21 || wx > bx1 + 21;
    if (!(behind || sides || wz > near + 40) || Math.hypot(x, z) > R || (wz > near - 4 && Math.abs(x) < 34 && wz < near + 40)) continue;
    const far = Math.hypot(x, z) / R;
    lots.push({ x: wx, z: wz, w: 9.5 + rand() * 3.5, d: 9.5 + rand() * 3.5, h: 9 + rand() * 12 + far * rand() * 46 });
  }
  const g = new THREE.InstancedBufferGeometry();
  const base = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  g.index = base.index;
  for (const k of ['position', 'normal']) g.setAttribute(k, base.attributes[k]);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(lots.flatMap((b) => [b.x, b.z])), 2));
  g.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(lots.flatMap((b) => [b.w, b.h, b.d])), 3));
  const walls = ['#cfc6b8', '#b9a08a', '#d9d6cf', '#8f9aa5', '#a8705a', '#c7b79a', '#737d88'];
  const shade = new THREE.Color();
  g.setAttribute('wall', new THREE.InstancedBufferAttribute(new Float32Array(lots.flatMap(() => shade.set(walls[Math.floor(rand() * walls.length)]).toArray())), 3));
  g.instanceCount = lots.length;
  const towers = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { tint: sky.tint, low: sky.low, high: sky.high, haze: sky.haze, sunDir: sky.sunDir, night: sky.night },
    vertexShader: /* glsl */ `
      attribute vec2 at; attribute vec3 size, wall; varying vec3 vP, vN, vW, vC, vS;
      void main(){ vP = position * size; vN = normal; vC = wall; vS = size; vW = vP + vec3(at.x, ${Y.toFixed(2)}, at.y); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vP, vN, vW, vC, vS; uniform vec3 tint, low, high, haze, sunDir; uniform float night;
      ${NOISE}
      void main(){
        float sun = max(dot(vN, sunDir), 0.);
        vec3 lightIn = tint * (.34 + 1.05 * sun);
        vec3 c = vC * lightIn * (.93 + .07 * n(vW.xz * 2. + vW.y));
        if (abs(vN.y) < .5) {
          float across = abs(vN.x) > .5 ? vP.z + vS.z * .5 : vP.x + vS.x * .5, wide = abs(vN.x) > .5 ? vS.z : vS.x;
          float cols = floor(wide / 1.9), rows = floor((vS.y - 1.) / 3.1);
          vec2 q = vec2(across / wide * cols, (vP.y - .2) / 3.1), id = floor(q), f = fract(q);
          vec2 fw = fwidth(q) * .75;
          vec2 a = smoothstep(vec2(.2, .24) - fw, vec2(.2, .24) + fw, f) * (1. - smoothstep(vec2(.8, .8) - fw, vec2(.8, .8) + fw, f));
          float win = a.x * a.y * step(q.y, rows);
          float seed = h(id + floor(vC.xy * 91.) + floor(vW.xz * .0) + vN.xz * 7. + floor(vS.xy * 13.));
          vec3 view = normalize(vW - cameraPosition), r = reflect(view, vN);
          vec3 glass = mix(vec3(.05, .07, .09) * tint, mix(low, high, pow(max(r.y, 0.), .5)), .42);
          glass = mix(glass, mix(vec3(1.5, .92, .42), vec3(1.1, 1., .8), fract(seed * 31.)) * (.35 + .75 * fract(seed * 57.)), step(.52, seed) * smoothstep(.2, 1., night));
          // Marco y losa entre pisos
          c *= 1. - .18 * smoothstep(.06, .0, f.y) * step(q.y, rows);
          c = mix(c, glass, win);
        }
        float dist = length(cameraPosition - vW);
        c = mix(c, mix(haze, low, .5), 1. - exp(-max(0., dist - 25.) * .0085));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  towers.frustumCulled = false;
  root.add(towers);

  // Farolas de la acera, con su halo de luz en el suelo
  const poles = [];
  const heads = [];
  const pools = [];
  for (let x = bx0; x <= bx1; x += (bx1 - bx0) / 5) for (const z of [back - 2.4, near + 2.4]) {
    poles.push(new THREE.CylinderGeometry(0.05, 0.08, 5.2, 10).translate(x, Y + 2.6, z), new THREE.BoxGeometry(0.08, 0.06, 1.2).translate(x, Y + 5.2, z + (z < 0 ? -0.5 : 0.5)));
    heads.push(new THREE.BoxGeometry(0.22, 0.07, 0.5).translate(x, Y + 5.14, z + (z < 0 ? -0.9 : 0.9)));
    pools.push(new THREE.CircleGeometry(4.2, 32).rotateX(-PI / 2).translate(x, Y + 0.12, z + (z < 0 ? -0.6 : 0.6)));
  }
  const pole = new THREE.Mesh(mergeGeometries(poles), new THREE.MeshStandardMaterial({ color: '#2b2f35', roughness: 0.5, metalness: 0.6 }));
  root.add(pole);
  const glow = (body, extra) => new THREE.ShaderMaterial({
    uniforms: { night: sky.night }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float night; varying vec2 vUv; void main(){ ${body}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, ...extra,
  });
  root.add(new THREE.Mesh(mergeGeometries(heads), glow('gl_FragColor = vec4(mix(vec3(.75), vec3(5., 3.6, 2.), night), 1.);')));
  const pool = new THREE.Mesh(mergeGeometries(pools), glow('float d = length(vUv - .5) * 2.; gl_FragColor = vec4(vec3(1., .68, .36) * .5 * night * pow(max(0., 1. - d), 2.), 1.);', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.renderOrder = 1;
  root.add(pool);

  // Autos estacionados junto a la acera del fondo y del frente
  const cars = low ? 6 : 12;
  const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.15, metalness: 0.2 });
  const profile = new THREE.Shape([[-2.1, 0.3], [-2.15, 0.72], [-1.5, 0.86], [-0.85, 1.38], [0.65, 1.4], [1.25, 0.92], [2.05, 0.8], [2.12, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
  const shell = new THREE.ExtrudeGeometry(profile, { depth: 1.5, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.12, bevelSegments: 4, curveSegments: 4 }).translate(0, 0, -0.75);
  const cabin = new THREE.Shape([[-1.32, 0.9], [-0.8, 1.31], [0.6, 1.33], [1.08, 0.93]].map(([x, y]) => new THREE.Vector2(x, y)));
  const windows = new THREE.ExtrudeGeometry(cabin, { depth: 1.76, bevelEnabled: false }).translate(0, 0, -0.88);
  const wheels = [];
  for (const x of [-1.35, 1.3]) for (const z of [-0.78, 0.78]) wheels.push(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 20).rotateX(PI / 2).translate(x, 0.33, z).toNonIndexed());
  const blackParts = mergeGeometries([windows, ...wheels]);
  const cm = new THREE.InstancedMesh(shell, bodyMat, cars);
  const cd = new THREE.InstancedMesh(blackParts, dark, cars);
  const paints = ['#b8bcc2', '#22262c', '#7d1f22', '#e8e8e4', '#27406b', '#4d5a4c'];
  for (let i = 0; i < cars; i++) {
    const front = i % 3 === 2;
    o.position.set(site.cx + (i - cars / 2) * 6.3 + rand() * 1.5, Y + 0.02, front ? near + 4.3 : back - 4.3);
    o.rotation.set(0, rand() < 0.5 ? 0 : PI, 0);
    o.updateMatrix();
    cm.setMatrixAt(i, o.matrix);
    cd.setMatrixAt(i, o.matrix);
    cm.setColorAt(i, new THREE.Color(paints[Math.floor(rand() * paints.length)]));
  }
  cm.computeBoundingSphere();
  cd.computeBoundingSphere();
  root.add(cm, cd);
  return root;
}

export const LEVANTAR = { playa: beach, ciudad: city };
