// Muebles interactivos: señalar, ficha con precio, colores, encendido y catálogo
import * as THREE from 'three';
import { TELAS, precio } from './catalogo.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const REACH = 6; // metros a los que aparecen los puntos

export function createShop({ house, muebles: MUEBLES, scene, camera, renderer, canvas, lamps, hide, draw, drawTv, visit, touch }) {
  const { pieces, parts, M, tv } = house;
  // Al cambiar de diseño se retira todo lo que esta tienda puso en la página
  const gone = new AbortController();
  const { signal } = gone;
  const byId = new Map(MUEBLES.map((m) => [m.id, m]));
  const units = (id) => pieces.filter((q) => q.id === id);
  const center = (q) => q.box.getCenter(new THREE.Vector3());
  const anchor = (q) => (byId.get(q.id).ancla ? new THREE.Vector3(...byId.get(q.id).ancla)
    : center(q).setY(THREE.MathUtils.lerp(q.box.min.y, q.box.max.y, byId.get(q.id).alto ?? 0.5)));
  const nearest = (id, x, z) => units(id).sort((a, b) => {
    const [p, q] = [center(a), center(b)];
    return Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z);
  })[0];

  // ---------- dibujar un mueble suelto ----------
  // Comparte los datos de la casa: solo cambia el tramo que se dibuja
  function build(q, mat) {
    const g = new THREE.Group();
    for (const s of q.slices) {
      const geo = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(s.geo.attributes)) geo.setAttribute(k, a);
      geo.setDrawRange(s.start, s.count);
      const m = new THREE.Mesh(geo, mat ?? s.mat);
      m.frustumCulled = false;
      if (s.mat.transparent) m.renderOrder = 3;
      g.add(m);
    }
    return g;
  }
  const models = new Map();
  // El brillo avisa al elegir y se apaga, para no tapar el color real del mueble
  const FLASH = 0.3;
  const glow = (opacity) => new THREE.MeshBasicMaterial({
    color: '#ffab3d', transparent: true, opacity, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  const marks = { hover: { mat: glow(0.05), q: null }, picked: { mat: glow(FLASH), q: null } };
  function mark(which, q) {
    const m = marks[which];
    if (m.q === q) return;
    if (m.mesh) scene.remove(m.mesh);
    m.q = q;
    m.mesh = null;
    if (!q) return;
    const key = which + q.key;
    if (!models.has(key)) models.set(key, build(q, m.mat));
    m.mesh = models.get(key);
    m.mesh.traverse((o) => { o.renderOrder = 5; });
    scene.add(m.mesh);
  }

  // ---------- señalar ----------
  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector3();
  function firstPiece() {
    let best = Infinity;
    let found = null;
    for (const { box, piece } of parts) {
      if (box.containsPoint(ray.ray.origin) || !ray.ray.intersectBox(box, hit)) continue;
      const d = hit.distanceToSquared(ray.ray.origin);
      if (d < best) {
        best = d;
        found = piece;
      }
    }
    return found;
  }
  function pick(x, y) {
    ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2), camera);
    return firstPiece();
  }

  // ---------- ficha ----------
  const ficha = $('#ficha');
  const on = { tv: false, luz: [true, true, true, true] };
  const tint = new Map();
  let picked = null;
  let flashed = null;

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(tv.w ?? 1.46, tv.h ?? 0.82), null);
  screen.rotation.y = tv.ry;
  screen.position.set(tv.x, tv.y, tv.z);
  screen.visible = false;
  house.root.add(screen);
  let tvImage = null;
  function setTv(v) {
    on.tv = v;
    if (v) {
      tvImage ??= new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType, samples: 4 });
      screen.material ??= new THREE.MeshBasicMaterial({ map: tvImage.texture, fog: false });
      drawTv(tvImage);
    }
    screen.visible = v;
  }
  function setLamp(i, v) {
    on.luz[i] = v;
    M[`shade${i}`].emissiveIntensity = v ? 1.5 : 0;
    const l = lamps[i];
    if (!l) return;
    l.intensity = v ? l.userData.full : 0;
  }
  function setTint(item, t) {
    tint.set(item.id, t);
    M[item.tela].color.set(t.base);
    M[`${item.tela}Claro`].color.set(t.claro);
    if (photos.has(item.id)) queue.push(item);
  }

  function control(item, q) {
    if (item.tela) {
      const now = tint.get(item.id) ?? TELAS[item.color ?? 0];
      const name = el('span', { textContent: now.nombre });
      const row = el('div', { className: 'telas' });
      for (const t of TELAS) {
        const b = el('button', { type: 'button', title: t.nombre, onclick() {
          setTint(item, t);
          name.textContent = t.nombre;
          for (const o of row.children) o.setAttribute('aria-pressed', o === b);
        } });
        b.style.setProperty('--tela', t.base);
        b.setAttribute('aria-label', `Color ${t.nombre}`);
        b.setAttribute('aria-pressed', t === now);
        row.append(b);
      }
      return [el('p', { className: 'tono' }, 'Color: ', name), row];
    }
    if (!item.accion) return [];
    const tv = item.accion === 'tv';
    const state = () => (tv ? on.tv : on.luz[q.luz]);
    const label = () => (state() ? 'Apagar' : 'Encender');
    const b = el('button', { type: 'button', className: 'btn alt', textContent: label(), onclick() {
      tv ? setTv(!on.tv) : setLamp(q.luz, !on.luz[q.luz]);
      b.textContent = label();
    } });
    b.dataset.switch = '';
    return [el('div', { className: 'acts' }, b)];
  }

  function select(q, { focus = false } = {}) {
    picked = q;
    flashed = null;
    mark('picked', q);
    mark('hover', null);
    document.body.classList.toggle('con-ficha', !!q);
    ficha.hidden = !q;
    if (!q) return;
    const item = byId.get(q.id);
    const n = units(q.id).length;
    ficha.querySelector('h2').textContent = item.nombre;
    ficha.querySelector('.precio').textContent = precio(item.precio) + (n > 1 ? ' por unidad' : '');
    ficha.querySelector('.detalle').textContent = item.detalle;
    ficha.querySelector('.medidas').textContent = `${item.medidas}${n > 1 ? `. Hay ${n}.` : ''}`;
    ficha.querySelector('.control').replaceChildren(...control(item, q));
    if (focus) ficha.focus({ preventScroll: true });
  }
  ficha.querySelector('[data-cerrar]').addEventListener('click', () => select(null), { signal });

  // ---------- puntos sobre los muebles ----------
  const layer = $('#puntos');
  const dots = MUEBLES.filter((m) => m.punto !== false).map((item) => {
    const b = el('button', { type: 'button', className: 'punto', hidden: true }, el('span', { textContent: `${item.nombre}, ${precio(item.precio)}` }));
    const d = { item, b, q: null, at: new THREE.Vector3() };
    b.addEventListener('click', () => select(d.q, { focus: true }));
    layer.append(b);
    return d;
  });
  const v = new THREE.Vector3();
  const project = (at) => {
    v.copy(at).project(camera);
    return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * canvas.clientHeight];
  };
  let checked = 0;
  function updateDots(now, show) {
    if (!show) {
      for (const d of dots) d.b.hidden = true;
      return;
    }
    if (now - checked > 160) {
      checked = now;
      const used = [];
      for (const d of dots) {
        d.q = null;
        const list = units(d.item.id).map((q) => ({ q, at: anchor(q) })).map((o) => ({ ...o, far: o.at.distanceTo(camera.position) }));
        for (const { q, at, far } of list.sort((a, b) => a.far - b.far)) {
          if (far > REACH) break;
          const s = project(at);
          if (!s || s[0] < 20 || s[0] > innerWidth - 20 || s[1] < 20 || s[1] > canvas.clientHeight - 20) continue;
          if (used.some((u) => Math.hypot(u[0] - s[0], u[1] - s[1]) < 40)) continue;
          ray.set(camera.position, at.clone().sub(camera.position).normalize());
          if (firstPiece() !== q) continue;
          d.q = q;
          d.at.copy(at);
          used.push(s);
          break;
        }
      }
    }
    for (const d of dots) {
      const s = d.q && project(d.at);
      d.b.hidden = !s;
      if (!s) continue;
      d.b.style.transform = `translate(${s[0]}px, ${s[1]}px)`;
      d.b.classList.toggle('izq', s[0] > innerWidth * 0.6);
      d.b.classList.toggle('on', d.q === picked);
    }
  }

  // ---------- puntero ----------
  const tag = $('#etiqueta');
  let mouse = null;
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; }, { signal });
  canvas.addEventListener('click', (e) => {
    // Arrastrar para mirar no cuenta como elegir
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    select(pick(e.clientX, e.clientY));
  }, { signal });
  if (!touch) {
    canvas.addEventListener('pointermove', (e) => { mouse = e.buttons ? null : [e.clientX, e.clientY]; }, { signal });
    canvas.addEventListener('pointerleave', () => { mouse = null; }, { signal });
  }
  function updateHover() {
    const q = mouse && pick(...mouse);
    mark('hover', q && q !== picked ? q : null);
    canvas.classList.toggle('sobre', !!q);
    tag.hidden = !q;
    if (!q) return;
    const item = byId.get(q.id);
    tag.textContent = `${item.nombre}, ${precio(item.precio)}`;
    const x = Math.min(mouse[0] + 16, innerWidth - tag.offsetWidth - 12);
    tag.style.transform = `translate(${x}px, ${Math.max(8, mouse[1] - 42)}px)`;
  }

  // ---------- fotos del catálogo ----------
  const photos = new Map();
  const queue = [];
  const lens = new THREE.PerspectiveCamera(30, 1, 0.1, 160);
  const backdrop = new THREE.Color(1.5, 1.53, 1.6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), house.shadowMat);
  function shoot(item) {
    const q = nearest(item.id, ...item.ver);
    const key = `foto${q.key}`;
    if (!models.has(key)) models.set(key, build(q));
    const size = q.box.getSize(new THREE.Vector3());
    const model = models.get(key);
    model.position.copy(center(q)).negate();
    const stand = new THREE.Group();
    stand.add(model);
    stand.rotation.y = item.cara;
    // Lejos de la casa, donde el sol llega sin sombras
    stand.position.set(120, 0, 120);
    if (q.box.min.y < 0.1) {
      floor.scale.set(size.x * 1.6, 1, size.z * 1.6);
      floor.position.y = -size.y / 2 - 0.004;
      stand.add(floor);
    }

    const w = innerWidth;
    const h = canvas.clientHeight;
    const ch = Math.min(h, w * 0.75);
    const cw = (ch * 4) / 3;
    const t = Math.tan(THREE.MathUtils.degToRad(13));
    lens.aspect = w / h;
    lens.fov = THREE.MathUtils.radToDeg(2 * Math.atan((t * h) / ch));
    const flat = size.y < 0.05;
    const az = item.lado ?? -0.55;
    const up = flat ? 0.75 : 0.3;
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up));
    lens.position.copy(dir);
    lens.lookAt(0, 0, 0);
    lens.updateMatrixWorld();
    const toLens = lens.quaternion.clone().invert();
    let far = 0;
    for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
      v.set(size.x * sx, size.y * sy, size.z * sz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, item.cara).applyQuaternion(toLens);
      far = Math.max(far, Math.abs(v.y) / t + v.z, Math.abs(v.x) / ((t * 4) / 3) + v.z);
    }
    lens.position.multiplyScalar(far * 1.12).add(stand.position);
    lens.updateProjectionMatrix();

    const restore = hide();
    const old = scene.background;
    const exposure = renderer.toneMappingExposure;
    const shown = Object.values(marks).map((m) => m.mesh).filter(Boolean);
    for (const m of shown) m.visible = false;
    scene.background = backdrop;
    renderer.toneMappingExposure = 1;
    scene.add(stand);
    draw(lens);
    scene.remove(stand);
    stand.remove(floor);
    scene.background = old;
    renderer.toneMappingExposure = exposure;
    for (const m of shown) m.visible = true;
    restore();

    const out = photos.get(item.id);
    const k = canvas.width / w;
    out.getContext('2d').drawImage(canvas, ((w - cw) / 2) * k, ((h - ch) / 2) * k, cw * k, ch * k, 0, 0, out.width, out.height);
    out.classList.add('lista');
  }

  // ---------- catálogo ----------
  const dialog = $('#catalogo');
  const grid = dialog.querySelector('.rejilla');
  const filters = dialog.querySelector('.filtros');
  const rooms = ['Todo', ...new Set(MUEBLES.map((m) => m.cuarto))];
  function filter(room) {
    for (const b of filters.children) b.setAttribute('aria-pressed', b.textContent === room);
    for (const a of grid.children) a.hidden = room !== 'Todo' && a.dataset.cuarto !== room;
    dialog.scrollTop = 0;
  }
  function fillCatalog() {
    for (const r of rooms) filters.append(el('button', { type: 'button', textContent: r, onclick: () => filter(r) }));
    for (const item of MUEBLES) {
      const c = el('canvas', { width: 640, height: 480 });
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', item.nombre);
      photos.set(item.id, c);
      queue.push(item);
      const n = units(item.id).length;
      const see = el('button', { type: 'button', className: 'btn alt', textContent: 'Ver en su sitio', onclick: () => show(item) });
      see.setAttribute('aria-label', `Ver en su sitio: ${item.nombre}`);
      const a = el('article', {}, c,
        el('h3', { textContent: item.nombre }),
        el('p', { className: 'precio', textContent: precio(item.precio) }),
        el('p', { className: 'medidas', textContent: n > 1 ? `${item.medidas}. Hay ${n}.` : item.medidas }),
        see);
      a.dataset.cuarto = item.cuarto;
      grid.append(a);
    }
  }
  function open() {
    if (!photos.size) fillCatalog();
    tag.hidden = true;
    mouse = null;
    dialog.showModal();
    filter(picked ? byId.get(picked.id).cuarto : 'Todo');
  }
  function show(item) {
    dialog.close();
    const [x, z] = item.ver;
    const q = nearest(item.id, x, z);
    visit(x, z, anchor(q));
    select(q, { focus: true });
  }
  document.addEventListener('click', (e) => e.target.closest('[data-catalogo]') && open(), { signal });
  dialog.querySelector('[data-cerrar]').addEventListener('click', () => dialog.close(), { signal });

  return {
    select, pick, setTv, dots,
    get picked() { return picked; },
    get open() { return dialog.open; },
    /** Tras cambiar la hora o el lugar: la tele y las lámparas se ponen al día */
    refresh() {
      on.luz.forEach((v, i) => setLamp(i, v));
      if (on.tv) setTv(true);
    },
    dispose() {
      select(null);
      mark('hover', null);
      setTv(false);
      on.luz.forEach((_, i) => setLamp(i, true));
      house.root.remove(screen);
      tvImage?.dispose();
      gone.abort();
      tag.hidden = true;
      for (const n of [layer, grid, filters]) n.replaceChildren();
    },
    /** Con el catálogo abierto la casa no se ve: solo se toman las fotos pendientes */
    shoot() { if (queue.length) shoot(queue.shift()); },
    update(now, show) {
      flashed ??= now;
      const age = (now - flashed) / 1000;
      marks.picked.mat.opacity = FLASH * Math.max(0, 1 - Math.max(0, age - 0.25) / 0.9);
      updateDots(now, show);
      updateHover();
    },
  };
}
