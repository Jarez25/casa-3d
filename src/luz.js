// Luz dentro de la casa: cada cuarto guarda la luz que rebota en él (malla de sondas ya calculada)
// y los focos alumbran de verdad, con su cono, solo dentro de su espacio.
// Los archivos de public/luz se generan con: node herramientas/hornear.mjs
import * as THREE from 'three';

export const NY = 3; // sondas a lo alto
const PASO = 1.05; // metros entre sondas

/** cuartos: [x0, x1, z0, z1, alto, grupo, [bordes abiertos x0, x1, z0, z1]] */
export function mallaDe(cuartos) {
  let z = 0;
  const list = cuartos.map(([x0, x1, z0, z1, alto, grupo, abre = [0, 0, 0, 0]]) => {
    const nx = Math.max(2, Math.round((x1 - x0) / PASO));
    const nz = Math.max(2, Math.round((z1 - z0) / PASO));
    const r = { x0, x1, z0, z1, alto, grupo, abre, nx, nz, off: z };
    z += nz;
    return r;
  });
  return { list, nx: Math.max(...list.map((r) => r.nx)), nz: z };
}

const PARS = (n, f) => /* glsl */ `
  uniform highp sampler3D luzMalla; uniform vec4 luzA[${n}], luzB[${n}], luzC[${n}]; uniform float luzG[${n}]; uniform vec3 luzDim; uniform float luzOn;
  uniform vec4 focoA[${f}], focoB[${f}]; uniform vec3 focoColor;
  float luzRampa(float d, float e){ return e > 0. ? clamp((d + e) / (2. * e), 0., 1.) : step(0., d); }
  vec3 luzCuarto(int i, vec3 p, vec3 n){
    vec4 a = luzA[i], b = luzB[i]; vec3 dim = vec3(b.y, luzDim.y, b.z);
    vec3 q = clamp(vec3((p.x - a.x) / (a.y - a.x), p.y / b.x, (p.z - a.z) / (a.w - a.z)) * dim, vec3(.5), dim - .5);
    vec3 u = vec3(q.x / (7. * luzDim.x), q.y / luzDim.y, (b.w + q.z) / luzDim.z); vec3 s = vec3(1. / 7., 0., 0.);
    vec4 t0 = textureLod(luzMalla, u, 0.), t1 = textureLod(luzMalla, u + s, 0.), t2 = textureLod(luzMalla, u + s * 2., 0.), t3 = textureLod(luzMalla, u + s * 3., 0.),
      t4 = textureLod(luzMalla, u + s * 4., 0.), t5 = textureLod(luzMalla, u + s * 5., 0.), t6 = textureLod(luzMalla, u + s * 6., 0.);
    vec3 r = t0.xyz * .886227 + 1.023328 * (vec3(t0.w, t1.xy) * n.y + vec3(t1.zw, t2.x) * n.z + t2.yzw * n.x)
      + .858086 * (t3.xyz * n.x * n.y + vec3(t3.w, t4.xy) * n.y * n.z + t5.yzw * n.x * n.z)
      + vec3(t4.zw, t5.x) * (.743125 * n.z * n.z - .247708) + t6.xyz * .429043 * (n.x * n.x - n.y * n.y);
    return max(r, vec3(0.));
  }`;

const DIRECTA = (n, f) => /* glsl */ `
  vec3 luzP = ((vec4(geometryPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz;
  vec3 luzN = normalize((vec4(geometryNormal, 0.) * viewMatrix).xyz);
  vec3 luzE = vec3(0.); float luzW = 0., luzGrupo = -1., luzMax = .01;
  if (luzOn > -.5) {
    vec3 q = luzP + luzN * .1;
    for (int i = 0; i < ${n}; i++) {
      vec4 a = luzA[i], c = luzC[i];
      float w = luzRampa(q.x - a.x, c.x) * luzRampa(a.y - q.x, c.y) * luzRampa(q.z - a.z, c.z) * luzRampa(a.w - q.z, c.w) * step(q.y, luzB[i].x) * step(-.12, q.y);
      if (w <= 0.) continue;
      luzE += w * luzCuarto(i, luzP + luzN * .32, luzN) * luzOn; luzW += w;
      if (w > luzMax) { luzMax = w; luzGrupo = luzG[i]; }
    }
    luzW = min(luzW, 1.);
  }
  for (int i = 0; i < ${f}; i++) {
    vec4 a = focoA[i], b = focoB[i];
    if (b.w <= 0. || abs(a.w - luzGrupo) > .5) continue;
    vec3 d = a.xyz - luzP; float q = dot(d, d);
    if (q > 36.) continue;
    vec3 l = d * inversesqrt(q); float cono = smoothstep(b.z, b.y, -l.y * b.x), fin = 1. - q * q / 1296.;
    if (cono <= 0.) continue;
    directLight.direction = normalize((viewMatrix * vec4(l, 0.)).xyz);
    directLight.color = focoColor * (b.w * cono * fin * fin / max(q, .03));
    directLight.visible = true;
    RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }`;

const REBOTE = /* glsl */ `
  vec3 luzCielo = irradiance; irradiance = vec3(0.);
  #include <lights_fragment_maps>
  { // Dentro manda la malla; el reflejo se ajusta a lo iluminado que está el cuarto
    float k = dot(luzE, vec3(.3333)) / max(dot(irradiance, vec3(.3333)) * max(luzW, .001), .001);
    radiance *= mix(1., clamp(k, .12, 1.5), luzW);
    irradiance = luzE + (irradiance + luzCielo) * (1. - luzW);
  }`;

/** Enchufa la malla y los focos a los materiales de una casa */
export function createLuz({ cuartos, focos, materials, low }) {
  const malla = mallaDe(cuartos);
  const n = malla.list.length;
  for (const f of focos) f.grupo ??= malla.list.find((r) => f.x > r.x0 && f.x < r.x1 && f.z > r.z0 && f.z < r.z1)?.grupo ?? -1;
  const F = Math.min(focos.length, low ? 14 : 40) || 1;
  const V4 = (fn) => malla.list.map((r) => new THREE.Vector4(...fn(r)));
  const size = 7 * malla.nx * NY * malla.nz * 4;
  const tex = new THREE.Data3DTexture(new Uint16Array(size), 7 * malla.nx, NY, malla.nz);
  tex.type = THREE.HalfFloatType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const u = {
    luzMalla: { value: tex }, luzDim: { value: new THREE.Vector3(malla.nx, NY, malla.nz) }, luzOn: { value: -1 },
    luzA: { value: V4((r) => [r.x0, r.x1, r.z0, r.z1]) }, luzB: { value: V4((r) => [r.alto, r.nx, r.nz, r.off]) }, luzC: { value: V4((r) => r.abre) }, luzG: { value: malla.list.map((r) => r.grupo) },
    focoA: { value: Array.from({ length: F }, () => new THREE.Vector4()) }, focoB: { value: Array.from({ length: F }, () => new THREE.Vector4()) }, focoColor: { value: new THREE.Color('#ffd9a8') },
  };
  for (const m of materials) {
    if (m.userData.sinLuz || !m.isMeshStandardMaterial) continue;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${PARS(n, F)}`)
        .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\n${DIRECTA(n, F)}`)
        .replace('#include <lights_fragment_maps>', REBOTE);
    };
    m.customProgramCacheKey = () => `luz${n}-${F}`;
  }
  let fuerza = 1;
  const niveles = new Map(); // luz media de cada cuarto
  /** El ojo se acostumbra al color del cuarto: quita la mitad del tinte y anota cuánta luz hay */
  function acostumbra() {
    const a = tex.image.data;
    const H = THREE.DataUtils;
    const suma = new Map();
    const cada = (r, fn) => { for (let z = r.off; z < r.off + r.nz; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < r.nx; x++) fn((t) => ((z * NY + y) * 7 * malla.nx + t * malla.nx + x) * 4); };
    for (const r of malla.list) cada(r, (at) => {
      const s = suma.get(r.grupo) ?? [0, 0, 0, 0];
      for (let e = 0; e < 3; e++) s[e] += H.fromHalfFloat(a[at(0) + e]) * 0.886;
      s[3]++;
      suma.set(r.grupo, s);
    });
    niveles.clear();
    for (const [g, s] of suma) niveles.set(g, [0, 1, 2].map((e) => s[e] / s[3]));
    for (const r of malla.list) {
      const m = niveles.get(r.grupo);
      const lum = (m[0] + m[1] + m[2]) / 3;
      const gana = m.map((v) => Math.sqrt(lum / Math.max(v, 1e-4)));
      cada(r, (at) => { for (let i = 0; i < 27; i++) { const k = at(i >> 2) + (i & 3); a[k] = H.toHalfFloat(H.fromHalfFloat(a[k]) * gana[i % 3]); } });
    }
  }
  let orden = null;
  return {
    malla, tex, uniforms: u,
    /** Datos de la malla para una hora; sin ellos se usa la luz general */
    datos(d) {
      if (d && d.length === size) {
        tex.image.data.set(d);
        acostumbra();
        tex.needsUpdate = true;
        u.luzOn.value = 1;
      } else {
        if (d) console.warn('La malla de luz no corresponde a este modelo: hay que volver a hornearla');
        u.luzOn.value = -1;
      }
    },
    fuerza(k, color) { fuerza = k; orden = null; if (color) u.focoColor.value.set(color); },
    niveles,
    /** Luz media del cuarto donde está el punto, o null si es afuera */
    nivel(p) {
      if (u.luzOn.value < 1) return null;
      const r = malla.list.find((q) => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1 && p.y < q.alto);
      const m = r && niveles.get(r.grupo);
      return m ? (m[0] + m[1] + m[2]) / 3 : null;
    },
    /** Sube al sombreador los focos más cercanos a la cámara */
    mira(p) {
      if (orden && (F === focos.length || orden.distanceToSquared(p) < 0.25)) return;
      orden = p.clone();
      const list = F === focos.length ? focos : [...focos].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) - Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z));
      for (let i = 0; i < F; i++) {
        const f = list[i];
        if (!f) break;
        u.focoA.value[i].set(f.x, f.y, f.z, f.grupo);
        u.focoB.value[i].set(f.dir ?? -1, f.dentro ?? 0.93, f.fuera ?? 0.45, (f.k ?? 1) * fuerza);
      }
    },
  };
}
