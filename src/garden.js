import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './textures.js';

const PI = Math.PI;
const Y = -0.13; // nivel del césped

/** Terreno de un diseño; `site` dice dónde está la casa y qué dejar libre, `sky` trae la luz del momento */
export function buildGarden({ tex }, { low, site, sky }) {
  const { time } = sky;
  const { cx, cz, rx, rz } = site;
  const root = new THREE.Group();
  const green = new THREE.Group(); // césped: bosque y ciudad
  const forest = new THREE.Group(); // solo bosque
  root.add(green, forest);
  const rand = rng(77);
  const between = (a, b) => a + rand() * (b - a);

  // ---------- terreno ----------
  const ground = new THREE.RingGeometry(0.01, 95, 96, 40).rotateX(-PI / 2);
  const p = ground.attributes.position;
  const uv = ground.attributes.uv;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    uv.setXY(i, x, z);
    // Bajo los árboles el suelo se oscurece
    const shade = 1 - 0.62 * THREE.MathUtils.smoothstep(Math.hypot((x * 15.5) / rx, (z * 0.9 * 17) / rz), 15, 23);
    const n = 0.93 + 0.07 * Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) * Math.cos(z * 0.6);
    col.set([shade * n, shade * n, shade * n * 0.96], i * 3);
  }
  ground.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const lawnMat = new THREE.MeshStandardMaterial({ ...tex.grass, vertexColors: true, roughness: 1, color: new THREE.Color(1.75, 1.7, 1.2) });
  // Segunda capa a otra escala: rompe la repetición vista desde el aire
  lawnMat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 far = texture2D(map, vMapUv * .173 + .37).rgb;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * far * 5., .45);`);
  };
  const lawn = new THREE.Mesh(ground, lawnMat);
  lawn.position.set(cx, Y, cz + 0.5);
  lawn.receiveShadow = true;
  green.add(lawn);

  // ---------- hierba en volumen ----------
  const [bx0, bx1, bz0, bz1] = site.hierba;
  const blades = [];
  for (let i = 0; i < 9; i++) {
    const h = between(0.05, 0.105);
    const w = between(0.006, 0.01);
    const g = new THREE.BufferGeometry();
    const lean = between(0.012, 0.05);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.7, h * 0.55, lean * 0.35, w * 0.7, h * 0.55, lean * 0.35, 0, h, lean], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0.25, 0, 1, 0.25, 0, 1, 0.25, 0, 1, 0.25, 0, 1, 0.25], 3));
    const tip = between(0.8, 1.1);
    const c = (k) => [0.2 * k * tip, 0.33 * k * tip, 0.075 * k * tip];
    g.setAttribute('color', new THREE.Float32BufferAttribute([...c(0.3), ...c(0.3), ...c(0.75), ...c(0.75), ...c(1.15)], 3));
    g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    g.rotateY(rand() * PI * 2).translate(between(-0.07, 0.07), 0, between(-0.07, 0.07));
    blades.push(g);
  }
  const bladeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.6 });
  bladeMat.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      transformed.xz += position.y * position.y * 2.2 * vec2(sin(time * 1.3 + root.x * .8 + root.z * .5), cos(time * 1.1 + root.z * .7));`);
    // Sin invertir la normal en la cara trasera: la hierba recibe luz pareja
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  // Las tapas de registro quedan despejadas
  const tapa = (x, z, m) => (site.tapas ?? []).some(([a, b]) => Math.abs(x - a) < 0.34 + m && Math.abs(z - b) < 0.34 + m);
  const count = low ? 9000 : 42000;
  const grass = new THREE.InstancedMesh(mergeGeometries(blades), bladeMat, count);
  const o = new THREE.Object3D();
  for (let i = 0; i < count;) {
    const x = between(bx0, bx1);
    const z = between(bz0, bz1);
    // Se ralea hacia afuera para que no se note dónde termina
    if (site.dentro(x, z) || site.camino(x, z) || rand() < THREE.MathUtils.smoothstep(Math.hypot((x - (bx0 + bx1) / 2) / ((bx1 - bx0) / 2), (z - (bz0 + bz1) / 2) / ((bz1 - bz0) / 2)), 0.6, 1) || tapa(x, z, 0.03)) continue;
    o.position.set(x, Y, z);
    o.rotation.set(0, rand() * PI * 2, 0);
    o.scale.setScalar(between(0.75, 1.3));
    o.updateMatrix();
    grass.setMatrixAt(i++, o.matrix);
  }
  grass.receiveShadow = true;
  green.add(grass);

  // ---------- plantas reales ----------
  // Reparte copias de cada variante del modelo en una lista de sitios
  function scatter(model, spots, cast = true) {
    const variants = [];
    model.updateMatrixWorld(true);
    for (const child of model.children) {
      const parts = [];
      child.traverse((m) => m.isMesh && parts.push(m));
      if (parts.length) variants.push(parts);
    }
    const groups = variants.map(() => []);
    for (const s of spots) groups[(s.v ?? Math.floor(rand() * variants.length)) % variants.length].push(s);
    variants.forEach((parts, vi) => {
      const list = groups[vi];
      if (!list.length) return;
      for (const m of parts) {
        const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
        // Cada variante viene separada en el archivo: se centra en su base
        const b = variantBase(parts);
        g.translate(-b.x, -b.y, -b.z);
        m.material.side = THREE.DoubleSide;
        m.material.envMapIntensity = 0.8;
        const inst = new THREE.InstancedMesh(g, m.material, list.length);
        list.forEach((s, i) => {
          o.position.set(s.x, s.y ?? Y, s.z);
          o.rotation.set(0, s.r ?? rand() * PI * 2, 0);
          o.scale.setScalar(s.s);
          o.updateMatrix();
          inst.setMatrixAt(i, o.matrix);
        });
        inst.castShadow = cast;
        inst.receiveShadow = true;
        inst.computeBoundingSphere();
        root.add(inst);
      }
    });
  }
  function variantBase(parts) {
    const b = new THREE.Box3();
    for (const m of parts) b.expandByObject(m);
    const c = b.getCenter(new THREE.Vector3());
    c.y = b.min.y;
    return c;
  }

  const flowers = [];
  const low1 = [];
  const big = [];
  for (const [x0, x1, z] of site.arriates) {
    const n = Math.round((x1 - x0) * (low ? 6 : 11));
    for (let i = 0; i < n; i++) {
      flowers.push({ x: between(x0 + 0.1, x1 - 0.1), z: z + between(-0.32, 0.32), y: Y + 0.06, s: between(0.9, 1.5) });
      low1.push({ x: between(x0 + 0.1, x1 - 0.1), z: z + between(-0.2, 0.4), y: Y + 0.06, s: between(1, 1.7) });
    }
    for (let x = x0 + 0.35; x < x1; x += 1.15) big.push({ x: x + between(-0.15, 0.15), z: z + between(-0.15, 0.1), y: Y + 0.05, s: between(0.7, 1) });
  }
  for (const [x, z, s] of site.grandes) big.push({ x, z, s, v: 0 });
  const libres = (l, m) => l.filter((p) => !tapa(p.x, p.z, m));
  const beddings = { periwinkle: libres(flowers, 0.12), gazania: libres(low1, 0.15), anthurium: libres(big, 0.3) };

  // ---------- bosque ----------
  const spots = [];
  const blocked = (x, z) => {
    // Deja libres las cámaras aéreas, lo que ven y el lado del texto de portada
    if (site.despejado(x, z)) return true;
    return ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
  };
  for (let tries = 0; spots.length < (low ? 260 : 430) && tries < 20000; tries++) {
    const a = rand() * PI * 2;
    const d = Math.min(rx, rz) + 36 * rand() ** 1.25;
    const x = cx + Math.cos(a) * d * 1.04;
    const z = cz + Math.sin(a) * d * 1.08;
    if (blocked(x, z)) continue;
    const gap = 1.7 + d * 0.035;
    if (spots.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < gap * gap)) continue;
    spots.push({ x, z, d });
  }
  // Ciudad: árboles de acera, solo robles
  const street = [];
  for (let x = cx - 60; x <= cx + 60; x += 8.5) street.push({ x: x + between(-0.8, 0.8), z: site.fondo - 7.6, d: 10 });
  // [alto del árbol en metros, qué parte de la foto ocupa]
  const KINDS = { oak: [8, 0.888], olive: [6.5, 0.883], fir_a: [10.5, 0.992], fir_b: [8.5, 1] };
  const names = Object.keys(KINDS);
  const byKind = Object.fromEntries(names.map((n) => [n, []]));
  for (const s of spots) {
    // Cerca de la casa, frondosos; al fondo dominan los abetos
    const fir = rand() < THREE.MathUtils.smoothstep(s.d, 14, 34) * 0.65 + 0.12;
    byKind[fir ? (rand() < 0.5 ? 'fir_a' : 'fir_b') : rand() < 0.68 ? 'oak' : 'olive'].push(s);
  }
  const quad = new THREE.PlaneGeometry(2, 2);
  function addTree(n, map) {
    plantTrees(n, map, byKind[n], forest);
    if (n === 'oak') plantTrees(n, map, street, city);
  }
  const city = new THREE.Group();
  root.add(city);
  function plantTrees(n, map, list, group) {
    if (!list.length) return;
    const half = KINDS[n][1];
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    g.setAttribute('uv', quad.attributes.uv);
    const at = new Float32Array(list.length * 4);
    const look = new Float32Array(list.length * 3);
    list.forEach((s, i) => {
      const R = (KINDS[n][0] * (rand() < 0.3 ? between(0.3, 0.5) : between(0.8, 1.3))) / (2 * half);
      at.set([s.x, Y - 0.05 + R * half, s.z, R], i * 4);
      look.set([Math.floor(rand() * 2), rand() < 0.5 ? -1 : 1, between(0.72, 1.08)], i * 3);
    });
    g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
    g.setAttribute('look', new THREE.InstancedBufferAttribute(look, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, time, fogColor: sky.haze, tint: sky.tint },
      // Fotos del árbol a tres alturas de cámara: se elige según desde dónde se mira
      vertexShader: /* glsl */ `
        attribute vec4 at; attribute vec3 look; uniform float time;
        varying vec2 vA, vB; varying float vMix, vTone, vDist;
        void main(){
          vec3 toCam = cameraPosition - at.xyz;
          float d = length(toCam); toCam /= d;
          vec3 right = normalize(cross(vec3(0., 1., 0.), toCam)), up = cross(toCam, right);
          vec2 q = position.xy; q.x += (uv.y * uv.y) * .012 * sin(time * .9 + at.x * 1.7);
          float el = clamp((degrees(asin(clamp(toCam.y, -1., 1.))) - 6.) / 28., 0., 1.999);
          float row = floor(el);
          vMix = smoothstep(.3, .7, el - row);
          vec2 c = vec2(look.y > 0. ? uv.x : 1. - uv.x, uv.y);
          vA = (vec2(look.x, 2. - row) + c) / vec2(2., 3.);
          vB = (vec2(look.x, 1. - row) + c) / vec2(2., 3.);
          vTone = look.z; vDist = d;
          gl_Position = projectionMatrix * viewMatrix * vec4(at.xyz + (right * q.x + up * q.y) * at.w, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform vec3 fogColor, tint;
        varying vec2 vA, vB; varying float vMix, vTone, vDist;
        void main(){
          vec4 a = texture2D(map, vA), b = texture2D(map, vB), c = mix(a, b, vMix);
          if (c.a < .42) discard;
          vec3 col = c.rgb / pow(c.a, 2.2) * vTone * 1.25 * tint;
          col = mix(col, fogColor * .55, 1. - exp(-max(0., vDist - 26.) * .0065));
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    group.add(mesh);
    g.instanceCount = list.length;
  }

  // Sombra suave bajo cada árbol cercano
  const near = spots.filter((s) => s.d < 30);
  const blob = document.createElement('canvas');
  blob.width = blob.height = 128;
  const x2 = blob.getContext('2d');
  for (let i = 0; i < 90; i++) {
    const a = rand() * PI * 2;
    const r = Math.sqrt(rand()) * 42;
    const gx = 64 + Math.cos(a) * r;
    const gy = 64 + Math.sin(a) * r;
    const gr = x2.createRadialGradient(gx, gy, 0, gx, gy, between(8, 18));
    gr.addColorStop(0, 'rgba(8,16,6,.17)');
    gr.addColorStop(1, 'rgba(8,16,6,0)');
    x2.fillStyle = gr;
    x2.fillRect(0, 0, 128, 128);
  }
  const shadows = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false, opacity: 0.85 }),
    near.length,
  );
  near.forEach((s, i) => {
    o.position.set(s.x + 1.3, Y + 0.015 + i * 0.00002, s.z - 1.4);
    o.rotation.set(0, rand() * 6, 0);
    o.scale.set(between(6, 8), 1, between(6, 8));
    o.updateMatrix();
    shadows.setMatrixAt(i, o.matrix);
  });
  shadows.frustumCulled = false;
  forest.add(shadows);

  return {
    root, scatter, grass, addTree,
    addPlant: (name, model) => scatter(model, beddings[name]),
    setPlace(place) {
      green.visible = place !== 'playa';
      forest.visible = place === 'bosque';
      city.visible = place === 'ciudad';
    },
  };
}
