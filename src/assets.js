import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Tamaño real, en metros, que cubre cada textura.
const TEXTURES = {
  marble: [2.4], wood: [2.2, 'nor', 'arm'], walnut: [1.5], linen: [0.55, 'nor'], rug: [0.5, 'nor'],
  plaster: [1.6, 'nor'], concrete: [1.8, 'nor'], grass: [2.2, 'nor'], tile: [1.2],
};
// Solo las usa el dúplex: se piden al abrirlo. [ancho, alto] cuando la imagen no es cuadrada
const EXTRAS = { bloque: [[3.2, 1.6], 'nor'], cemento: [4, 'arm'], adoquin: [1.6, 'nor'] };
const PLANTS = ['anthurium', 'pachira', 'periwinkle', 'gazania'];
const TREES = ['oak', 'olive', 'fir_a', 'fir_b'];


// En redes inestables un archivo suelto puede fallar: se reintenta antes de rendirse.
async function retry(fn, times = 4) {
  for (let n = 1; ; n++) {
    try {
      return await fn();
    } catch (err) {
      if (n === times) throw err;
      await new Promise((r) => setTimeout(r, 500 * 2 ** n));
    }
  }
}

const tl = new THREE.TextureLoader();

async function texture(url, metres, color) {
  const t = await tl.loadAsync(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  // Los UV de la casa van en metros
  const [w, h] = [metres].flat();
  t.repeat.set(1 / w, 1 / (h ?? w));
  t.anisotropy = 8;
  return t;
}

/** Texturas que solo necesita un diseño */
export async function loadExtras(tex) {
  await Promise.all(Object.entries(EXTRAS).filter(([name]) => !tex[name]).flatMap(([name, [metres, extra]]) => {
    const set = (tex[name] = {});
    return [
      retry(() => texture(`/tex/${name}.webp`, metres, true)).then((t) => (set.map = t)),
      retry(() => texture(`/tex/${name}_${extra}.webp`, metres)).then((t) => (set[extra === 'nor' ? 'normalMap' : 'roughnessMap'] = t)),
    ];
  }));
}

/** Lo imprescindible para mostrar la casa (cerca de 1 MB) */
export async function loadAssets(onProgress) {
  const out = { tex: {} };
  const jobs = [];
  let done = 0;
  const job = (fn, use) => jobs.push(retry(fn).then((v) => {
    use(v);
    onProgress(++done / jobs.length);
  }));

  for (const [name, [metres, ...extra]] of Object.entries(TEXTURES)) {
    const set = (out.tex[name] = {});
    job(() => texture(`/tex/${name}.webp`, metres, true), (t) => (set.map = t));
    if (extra.includes('nor')) job(() => texture(`/tex/${name}_nor.webp`, metres), (t) => (set.normalMap = t));
    if (extra.includes('arm')) job(() => texture(`/tex/${name}_arm.webp`, metres), (t) => (set.roughnessMap = t));
  }
  job(() => new HDRLoader().setDataType(THREE.FloatType).loadAsync('/cielo.hdr'), (t) => {
    // El sol ya es una luz aparte: se recorta para no iluminar dos veces
    const d = t.image.data;
    for (let i = 0; i < d.length; i++) if (d[i] > 6) d[i] = 6;
    t.mapping = THREE.EquirectangularReflectionMapping;
    out.hdr = t;
  });
  // Silueta de follaje: solo sirve para dar sombra
  job(() => tl.loadAsync('/tex/hojas.webp'), (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    out.hojas = t;
  });
  await Promise.all(jobs);
  return out;
}

/** Vegetación: llega con la casa ya en pantalla. Si algo falla, el resto sigue. */
export function loadGreenery({ onPlant, onTree }) {
  const gl = new GLTFLoader();
  const report = (name) => (err) => console.warn(`No se pudo cargar ${name}`, err);
  return Promise.all([
    ...TREES.map((name) => retry(() => tl.loadAsync(`/arboles/${name}.webp`)).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.premultiplyAlpha = true; // evita bordes oscuros en las hojas
      onTree(name, t);
    }).catch(report(name))),
    ...PLANTS.map((name) => retry(() => gl.loadAsync(`/plantas/${name}.glb`)).then((g) => onPlant(name, g.scene)).catch(report(name))),
  ]);
}
