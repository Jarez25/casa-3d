import '@fontsource-variable/familjen-grotesk';
import './style.css';
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { loadAssets, loadExtras, loadGreenery } from './assets.js';
import { DISENOS } from './disenos.js';
import { HORAS, LEVANTAR, LUGARES, LUZ, createSky } from './escenarios.js';
import { buildGarden } from './garden.js';
import { createLuz } from './luz.js';
import { createPost } from './post.js';
import { createShop } from './tienda.js';
import { aim, createTour } from './tour.js';
import { createWalk } from './walk.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');
const you = $('#you');
const track = $('#track');
const planos = $('#planos');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SKY_TURN = -1.72;
const touch = matchMedia('(pointer: coarse)').matches;
const paint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));

// ---------- elección: diseño, lugar y hora (viven en la dirección, para compartir el enlace) ----------
const query = new URLSearchParams(location.search);
const valid = (key, list) => (list.includes(query.get(key)) ? query.get(key) : list[0]);
const choice = {
  diseno: valid('diseno', DISENOS.map((d) => d.id)),
  lugar: valid('lugar', LUGARES.map((l) => l[0])),
  hora: valid('hora', HORAS.map((h) => h[0])),
};
const design = () => DISENOS.find((d) => d.id === choice.diseno);

function planBox(d) {
  const x1 = Math.max(...d.plano.map((r) => r[2] + r[4]));
  const z1 = Math.max(...d.plano.map((r) => r[3] + r[5]));
  return `-0.3 ${(d.planoZ ?? 0) - 0.3} ${x1 + 0.6} ${z1 + 0.6}`;
}
const miniPlan = (d) => `<svg viewBox="${planBox(d)}" aria-hidden="true">${d.plano.map(([, , x, z, w, h]) => `<rect x="${x}" y="${z + (d.planoZ ?? 0)}" width="${w}" height="${h}"/>`).join('')}</svg>`;
const designButtons = () => DISENOS.map((d) => `<button type="button" data-set="diseno" data-valor="${d.id}" aria-pressed="${d.id === choice.diseno}">${miniPlan(d)}<b>${d.corto}</b><small>${d.dato}</small></button>`).join('');

let cards = [];
let planRooms = [];
/** Escribe las fichas, el plano y el selector del diseño elegido */
function writePage() {
  const d = design();
  const last = d.textos.length - 1;
  $('.cards').innerHTML = d.textos.map(([title, text], i) => {
    const ends = i === 0 || i === last;
    const next = i === last - 1 ? 'vista completa' : (d.textos[i + 1]?.[0] ?? '').toLowerCase();
    const acts = i === 0
      ? `<button class="btn" data-go="${d.paradas[1].id}">Entrar</button><button class="btn alt" data-walk>Caminar libremente</button>`
      : i === last
        ? '<button class="btn" data-walk>Caminar libremente</button><button class="btn alt" data-go="inicio">Volver al inicio</button>'
        : `<button class="btn alt" data-go="${d.paradas[i + 1].id}">Seguir: ${next}</button>`;
    const h = i ? 'h2' : 'h1';
    return `<section class="card${ends ? ' wide' : ''}${i ? '' : ' on'}"><${h}>${title}</${h}><p>${text}</p><div class="acts">${acts}</div>${i ? '' : `<div class="disenos" role="group" aria-label="Elegir diseño">${designButtons()}</div>`}</section>`;
  }).join('');
  $('.plan svg').setAttribute('viewBox', planBox(d));
  $('#cuartos').innerHTML = d.plano.map(([id, name, x, z, w, h]) => `<a href="#${id}" data-go="${id}" aria-label="Ir a: ${name}"><title>${name}</title><rect x="${x}" y="${z + (d.planoZ ?? 0)}" width="${w}" height="${h}"/></a>`).join('');
  $('[data-grupo=diseno]').innerHTML = designButtons();
  for (const [key, list] of [['lugar', LUGARES], ['hora', HORAS]]) {
    $(`[data-grupo=${key}]`).innerHTML = list.map(([id, name]) => `<button type="button" data-set="${key}" data-valor="${id}" aria-pressed="${id === choice[key]}">${name}</button>`).join('');
  }
  document.body.classList.toggle('ancho', !!d.ancho);
  document.title = `Recorrido 3D | ${d.nombre}`;
  track.style.height = `${(last + 5) * 100}vh`;
  cards = [...document.querySelectorAll('.card')];
  planRooms = [...document.querySelectorAll('.plan [data-go]')];
}
writePage();
const dressPage = () => document.body.classList.toggle('playa', choice.lugar === 'playa');
dressPage();

async function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: touch, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const post = touch ? null : createPost(renderer);

  const assets = await loadAssets((k) => { $('#loading').textContent = `Preparando la casa: ${Math.round(k * 100)} %`; });

  // ---------- escena común ----------
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#a9bcc4', 0.0045);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const photoEnv = pmrem.fromEquirectangular(assets.hdr).texture;
  const sky = createSky();
  const envs = {};
  /** Luz ambiente: de día, una foto de cielo real; a otras horas, el propio cielo dibujado */
  function ambient(hour, key) {
    if (LUZ[hour].foto) return photoEnv;
    if (!envs[key]) {
      const s = new THREE.Scene();
      s.add(sky.mesh);
      envs[key] = pmrem.fromScene(s, 0, 0.1, 200).texture;
      scene.add(sky.mesh);
    }
    return envs[key];
  }
  scene.add(sky.mesh);

  const fill = new THREE.HemisphereLight('#f2f0ec', '#cbbfae', 0.3);
  scene.add(fill);
  const sun = new THREE.DirectionalLight('#ffedd0', 5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 2.5;
  scene.add(sun, sun.target);
  const lights = Array.from({ length: touch ? 4 : 7 }, () => {
    const l = new THREE.PointLight('#ffdcb4', 1, 5, 1.7);
    scene.add(l);
    return l;
  });

  // Ramas fuera de cuadro: no se ven, pero el sol pasa entre sus hojas y deja la sombra moteada
  const follaje = new THREE.Group();
  const ramaMat = new THREE.MeshBasicMaterial({ map: assets.hojas, alphaTest: 0.5, side: THREE.DoubleSide, colorWrite: false, depthWrite: false });
  scene.add(follaje);
  function ramas() {
    follaje.clear();
    follaje.visible = choice.lugar !== 'playa';
    const dir = sun.position.clone().sub(sun.target.position).normalize();
    for (const [i, at] of (now.d.hojas ?? []).entries()) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), ramaMat);
      m.position.set(...at).addScaledVector(dir, 8.5);
      m.lookAt(m.position.clone().add(dir));
      m.rotateZ(i * 1.9);
      m.castShadow = true;
      follaje.add(m);
    }
  }

  const probe = new THREE.CubeCamera(0.1, 90, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }));
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 160);
  camera.rotation.order = 'YXZ';
  const walk = createWalk({ canvas, stick: $('#stick') });
  const draw = (cam) => (post ? post.render(scene, cam) : renderer.render(scene, cam));

  // ---------- diseños ----------
  const built = new Map();
  const trees = [];
  const plants = [];
  const plant = (w, [name, model]) => (name === 'pachira' ? w.garden.scatter(model, w.house.indoor) : w.garden.addPlant(name, model));
  /** Levanta un diseño la primera vez que se pide; después solo se muestra */
  function build(d) {
    if (built.has(d.id)) return built.get(d.id);
    const house = d.construir(assets);
    const garden = buildGarden(assets, { low: touch, site: d.sitio, sky });
    const group = new THREE.Group();
    group.add(house.root, garden.root);
    if (house.agua) group.add(house.agua(sky));
    const luz = createLuz({ cuartos: d.cuartosLuz, focos: house.focos, materials: house.materials, low: touch });
    for (const m of house.techo ?? []) m.material.alphaHash = true;
    const glassy = house.mirrors.map(({ x, y, z, ry, w, h }) => {
      const px = touch ? 384 : 768;
      const m = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: px, textureHeight: Math.round((px * h) / w), clipBias: 0.002, color: 0x8a8c8c });
      m.position.set(x, y, z);
      m.rotation.y = ry ?? 0;
      m.visible = false;
      group.add(m);
      return m;
    });
    const w = { d, house, garden, group, glassy, luz, mallas: {}, places: {}, env: null };
    for (const t of trees) garden.addTree(...t);
    for (const p of plants) plant(w, p);
    built.set(d.id, w);
    return w;
  }

  let now = null; // diseño en pantalla
  let light = LUZ.dia;
  let roofed = null;
  let tour = null;
  let shop = null;

  // Con techo, el sol solo entra por las ventanas; sin él, la maqueta queda a cielo abierto
  function setRoof(on) {
    if (on === roofed) return;
    roofed = on;
    for (const c of [...now.house.ceilings, ...(now.house.techo ?? [])]) c.castShadow = on;
    renderer.shadowMap.needsUpdate = true;
  }

  /** Un diseño puede orientar el sol a su manera */
  const solDe = (L) => now.d.sol?.[Object.keys(LUZ).find((k) => LUZ[k] === L)] ?? L.sol;
  /** Luz rebotada ya calculada para este diseño y hora; si no llega, se sigue sin ella */
  async function malla(w, hora) {
    w.mallas[hora] ??= fetch(`/luz/${w.d.id}-${hora}.bin`).then((r) => (r.ok && !r.headers.get('content-type')?.includes('html') ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((b) => new Uint16Array(b)).catch((err) => { console.warn('Sin malla de luz', err); delete w.mallas[hora]; return null; });
    return w.mallas[hora];
  }

  function sunlight(L) {
    const [cx, cz] = now.d.centro;
    sun.target.position.set(cx, 0, cz);
    const [x, y, z] = solDe(L);
    sun.position.set(cx + x, y, cz + z);
    sun.color.set(L.color);
    sun.intensity = L.fuerza;
    fill.intensity = L.relleno;
  }

  /** Aplica lugar y hora, y vuelve a calcular la luz que rebota dentro de la casa */
  async function relight() {
    const { d, house, garden, group, places, luz } = now;
    const L = (light = sky.set(choice.hora, d.sol?.[choice.hora]));
    luz.datos(await malla(now, choice.hora));
    luz.fuerza(L.foco, L.calido);
    luz.mira(new THREE.Vector3(...d.sonda));
    sunlight(L);
    ramas();
    scene.fog.color.set(L.niebla);
    scene.environment = ambient(choice.hora, `${choice.hora}${d.sol ? d.id : ''}`);
    scene.environmentIntensity = L.ambiente;
    // Gira la foto del cielo para que su sol coincida con la luz de la escena
    const giro = d.sol ? Math.atan2(solDe(L)[0], solDe(L)[2]) - Math.atan2(L.sol[0], L.sol[2]) : 0;
    scene.environmentRotation.y = L.foto ? SKY_TURN + giro : 0;
    lights.forEach((l, i) => {
      const [x, y, z, k] = d.luces[i];
      l.position.set(x, y, z);
      l.intensity = l.userData.full = k * L.lampara;
    });
    garden.setPlace(choice.lugar);
    if (LEVANTAR[choice.lugar] && !places[choice.lugar]) {
      places[choice.lugar] = LEVANTAR[choice.lugar]({ site: d.sitio, low: touch, sky, tex: assets.tex });
      group.add(places[choice.lugar]);
    }
    for (const [k, g] of Object.entries(places)) g.visible = k === choice.lugar;
    garden.grass.visible = true;

    roofed = null;
    setRoof(true);
    for (const m of house.materials) {
      m.envMap = scene.environment;
      m.envMapIntensity = 0.5;
    }
    probe.position.set(...d.sonda);
    scene.add(probe);
    // Compila los sombreadores en paralelo; hacerlo al primer dibujo congelaba la página
    renderer.setRenderTarget(probe.renderTarget);
    await renderer.compileAsync(scene, new THREE.PerspectiveCamera());
    renderer.setRenderTarget(null);
    if (touch) await renderer.compileAsync(scene, new THREE.PerspectiveCamera());
    // Tres pasadas: cada una suma un rebote de luz entre muros, piso y techo
    for (let i = 0; i < 3; i++) {
      renderer.shadowMap.needsUpdate = true;
      probe.update(renderer, scene);
      const old = now.env;
      now.env = pmrem.fromCubemap(probe.renderTarget.texture);
      for (const m of house.materials) {
        m.envMap = now.env.texture;
        m.envMapIntensity = i < 2 ? 0.85 : 1;
      }
      old?.dispose();
    }
    scene.remove(probe);
  }

  function openShop() {
    const { house, garden, group, d } = now;
    shop = createShop({
      house, muebles: d.muebles, scene, camera, renderer, canvas, touch, draw,
      lamps: [lights[0], lights[2], lights[3], lights[4]],
      // Estudio de fotos: escena vacía con luz de día. Devuelve cómo restaurarla
      hide() {
        const lamps = lights.map((l) => l.intensity);
        group.visible = sky.mesh.visible = follaje.visible = false;
        for (const l of lights) l.intensity = 0;
        sunlight(LUZ.dia);
        if (!light.foto) fill.intensity = 2.2;
        return () => {
          group.visible = sky.mesh.visible = true;
          follaje.visible = choice.lugar !== 'playa';
          lights.forEach((l, i) => { l.intensity = lamps[i]; });
          sunlight(light);
        };
      },
      // La tele muestra la propia casa vista desde el jardín
      drawTv(image) {
        const cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 160);
        cam.position.set(...d.tele[0]);
        cam.lookAt(...d.tele[1]);
        garden.grass.visible = true;
        renderer.setRenderTarget(image);
        renderer.render(scene, cam);
        renderer.setRenderTarget(null);
      },
      visit(x, z, at) {
        const { yaw, pitch } = aim(new THREE.Vector3(x, 1.6, z), at);
        walk.start(x, z, yaw);
        walk.state.pitch = pitch;
        document.body.classList.add('walking');
      },
    });
  }

  // ---------- recorrido ----------
  let tall = null;
  function setTour() {
    tall = innerHeight > innerWidth;
    // En vertical, las vistas aéreas pueden usar otro encuadre
    tour = createTour(now.d.paradas.map((s) => (tall && s.alto ? { ...s, ...s.alto } : s)));
  }

  let W = 1;
  let Hh = 1;
  function resize() {
    W = innerWidth;
    Hh = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.6 : 2));
    renderer.setSize(W, Hh, false);
    camera.aspect = W / Hh;
    post?.setSize();
    if (now && tall !== innerHeight > innerWidth) setTour();
  }
  addEventListener('resize', resize);

  const span = () => track.offsetHeight - innerHeight;
  const target = () => THREE.MathUtils.clamp((scrollY / span()) * tour.last, 0, tour.last);
  const goTo = (i) => scrollTo({ top: (i / tour.last) * span(), behavior: 'instant' });
  const indexOf = (id) => tour.stops.findIndex((s) => s.id === id);
  const fromHash = () => {
    const i = indexOf(location.hash.slice(1));
    if (i >= 0) goTo(i);
    return i;
  };
  history.scrollRestoration = 'manual';
  let p = 0;
  addEventListener('hashchange', fromHash);

  // ---------- cambiar de diseño, lugar u hora ----------
  let busy = false;
  let active = -1;
  let door = -1;
  let exposure = 1;
  async function mount(changedDesign) {
    if (changedDesign) {
      if (now) {
        exitWalk();
        shop.dispose();
        scene.remove(now.group);
      }
      if (design().extras) await loadExtras(assets.tex);
      now = build(design());
      scene.add(now.group);
      walk.setWorld(now.house.colliders, now.d.sitio.limites);
      setTour();
      active = -1;
      door = -1;
    }
    await relight();
    if (changedDesign) openShop();
    else shop.refresh();
    exposure = innerExposure();
  }
  async function change(key, value) {
    if (busy || choice[key] === value) return;
    busy = true;
    choice[key] = value;
    const url = new URL(location.href);
    for (const [k, v] of Object.entries(choice)) url.searchParams.set(k, v);
    if (key === 'diseno') url.hash = '';
    history.replaceState(null, '', url);
    for (const b of document.querySelectorAll(`[data-set=${key}]`)) b.setAttribute('aria-pressed', b.dataset.valor === value);
    $('#loading').textContent = key === 'diseno' ? `Preparando: ${design().nombre}` : 'Cambiando el escenario';
    document.body.classList.remove('ready');
    await new Promise((r) => setTimeout(r, calm.matches ? 0 : 260));
    renderer.setAnimationLoop(null);
    dressPage();
    try {
      if (key === 'diseno') {
        writePage();
        scrollTo({ top: 0, behavior: 'instant' });
        p = 0;
      }
      await paint();
      await mount(key === 'diseno');
    } finally {
      last = performance.now();
      frame(last);
      renderer.setAnimationLoop(frame);
      document.body.classList.add('ready');
      busy = false;
    }
  }

  // ---------- controles ----------
  const panel = $('#panel');
  const opener = $('[data-panel]');
  function setPanel(on) {
    panel.hidden = !on;
    opener.setAttribute('aria-expanded', on);
  }
  document.addEventListener('click', (e) => {
    const set = e.target.closest('[data-set]');
    if (set) {
      change(set.dataset.set, set.dataset.valor);
      return;
    }
    if (e.target.closest('[data-planos]')) import('./visor.js').then((m) => m.openPlans(design()));
    if (e.target.closest('[data-panel]')) setPanel(panel.hidden);
    else if (!e.target.closest('#panel')) setPanel(false);
    const go = e.target.closest('[data-go]');
    if (go) {
      e.preventDefault();
      if (walk.state.on) exitWalk();
      goTo(indexOf(go.dataset.go));
    }
    if (e.target.closest('[data-walk]')) enterWalk();
    if (e.target.closest('[data-exit]')) exitWalk();
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || shop.open || planos.open) return;
    if (!panel.hidden) {
      setPanel(false);
      opener.focus();
    } else if (shop.picked) shop.select(null);
    else if (walk.state.on) exitWalk();
  });

  const pose = { pos: new THREE.Vector3(), yaw: 0, pitch: 0 };
  function enterWalk() {
    tour.sample(p, pose);
    const inside = p > 0.9 && p < tour.last - 0.5 && walk.free(pose.pos.x, pose.pos.z);
    inside ? walk.start(pose.pos.x, pose.pos.z, pose.yaw) : walk.start(...now.d.caminar, 0);
    document.body.classList.add('walking');
    document.activeElement?.blur();
  }
  function exitWalk() {
    shop.select(null);
    walk.stop();
    document.body.classList.remove('walking');
  }

  function setActive(i) {
    if (i === active) return;
    active = i;
    cards.forEach((c, k) => {
      c.classList.toggle('on', k === i);
      c.inert = k !== i;
    });
    planRooms.forEach((r) => {
      const on = r.dataset.go === tour.stops[i]?.id;
      r.classList.toggle('on', on);
      on ? r.setAttribute('aria-current', 'location') : r.removeAttribute('aria-current');
    });
  }

  // ---------- bucle ----------
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!touch) addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / W - 0.5;
    mouse.y = e.clientY / Hh - 0.5;
  });
  const indoors = () => pose.pos.y < 2.7 && now.d.techado.some(([x0, x1, z0, z1]) => pose.pos.x > x0 && pose.pos.x < x1 && pose.pos.z > z0 && pose.pos.z < z1);
  const innerExposure = () => {
    if (!indoors()) return light.fuera;
    const n = now.luz.nivel(pose.pos);
    return light.dentro * (n ? THREE.MathUtils.clamp((0.52 / n) ** 0.6, 0.75, 2.1) : 1);
  };
  let last = performance.now();
  let seen = 0;

  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (shop.open) {
      shop.shoot();
      return;
    }
    if (planos.open) return;

    if (walk.state.on) {
      walk.update(dt);
      setActive(-1);
      const w = walk.state;
      pose.pos.set(w.x, 1.6, w.z);
      pose.yaw = w.yaw;
      pose.pitch = w.pitch;
      camera.clearViewOffset();
      camera.fov = W > Hh ? 62 : 78;
    } else {
      const goal = target();
      if (calm.matches) p = Math.round(goal);
      else {
        // Velocidad limitada: los saltos largos se recorren, no se teletransportan
        const step = (goal - p) * (1 - Math.exp(-dt * 4.5));
        p += THREE.MathUtils.clamp(step, -dt * 1.7, dt * 1.7);
      }
      tour.sample(p, pose);
      const k = calm.matches ? 0 : 1 - Math.exp(-dt * 4);
      mouse.sx += (mouse.x - mouse.sx) * k;
      mouse.sy += (mouse.y - mouse.sy) * k;
      pose.yaw -= mouse.sx * 0.14;
      pose.pitch -= mouse.sy * 0.07;

      // Vistas aéreas: la casa se corre para dejar sitio al texto
      const air = Math.max(0, 1 - p * 1.6, 1 - (tour.last - p) * 1.6);
      camera.fov = W > Hh ? 62 - air * 24 : 74 - air * 16;
      if (W > 820) camera.setViewOffset(W, Hh, -W * 0.15 * air, 0, W, Hh);
      else camera.setViewOffset(W, Hh, 0, Hh * (0.13 * air + 0.06), W, Hh);
      const n = Math.round(p);
      setActive(Math.abs(p - n) < 0.3 ? n : -1);
      // Al seguir el recorrido, la ficha del mueble se cierra
      if (!shop.picked) seen = p;
      else if (Math.abs(p - seen) > 0.35) shop.select(null);
    }

    document.body.classList.toggle('air', !walk.state.on && pose.pos.y > 5);
    camera.position.copy(pose.pos);
    camera.rotation.set(pose.pitch, pose.yaw, 0);
    camera.updateProjectionMatrix();

    // La puerta principal se abre al acercarse
    const [dx, dz] = now.d.puerta;
    const d = Math.hypot(pose.pos.x - dx, pose.pos.z - dz);
    const want = pose.pos.y > 3.5 ? 0 : THREE.MathUtils.clamp((4.3 - d) / 2.2, 0, 1);
    if (Math.abs(want - door) > 0.002) {
      door = door < 0 ? want : door + (want - door) * Math.min(1, dt * 9);
      now.house.frontDoor.rotation.y = Math.PI - door * 1.62;
      renderer.shadowMap.needsUpdate = true;
    }
    for (const o of now.house.otras ?? []) {
      const near = pose.pos.y > 3.5 ? 0 : THREE.MathUtils.clamp((4.3 - Math.hypot(pose.pos.x - o.x, pose.pos.z - o.z)) / 2.2, 0, 1);
      if (Math.abs(near - (o.k ?? -1)) < 0.002) continue;
      o.k = o.k === undefined ? near : o.k + (near - o.k) * Math.min(1, dt * 9);
      o.hoja.rotation.y = o.giro(o.k);
      renderer.shadowMap.needsUpdate = true;
    }
    // Visto desde el aire, el techo se desvanece y deja ver los cuartos
    for (const m of now.house.techo ?? []) {
      m.material.opacity = 1 - THREE.MathUtils.smoothstep(pose.pos.y, 3.6, 7.5);
      m.visible = m.material.opacity > 0.01;
    }

    you.setAttribute('transform', `translate(${pose.pos.x} ${pose.pos.z}) rotate(${(-pose.yaw * 180) / Math.PI})`);
    you.style.opacity = pose.pos.y > 3 ? 0 : 1;

    const inside = indoors();
    setRoof(pose.pos.y < 3.4);
    now.garden.grass.visible = pose.pos.y < 9;
    // Como el ojo: al entrar o salir, la exposición cambia poco a poco
    exposure += (innerExposure() - exposure) * (calm.matches ? 1 : 1 - Math.exp(-dt * 2.2));
    renderer.toneMappingExposure = exposure;
    for (const m of now.glassy) m.visible = inside && Math.hypot(pose.pos.x - m.position.x, pose.pos.z - m.position.z) < 3.4;
    if (!calm.matches) sky.time.value += dt;
    camera.updateMatrixWorld();
    now.luz.mira(pose.pos);
    const terrace = pose.pos.y < 2.7 && now.d.sitio.dentro(pose.pos.x, pose.pos.z);
    shop.update(t, (inside || terrace) && (walk.state.on || active >= 0));
    draw(camera);
  }

  await mount(true);
  resize();
  const first = fromHash();
  p = first >= 0 ? first : target();
  tour.sample(p, pose);
  exposure = innerExposure();
  frame(performance.now());
  renderer.setAnimationLoop(frame);
  document.body.classList.add('ready');
  loadGreenery({
    onTree(...t) {
      trees.push(t);
      for (const w of built.values()) w.garden.addTree(...t);
    },
    onPlant(...m) {
      plants.push(m);
      for (const w of built.values()) plant(w, m);
      renderer.shadowMap.needsUpdate = true;
    },
  }).then(() => document.body.classList.add('full'));

  if (import.meta.env.DEV) {
    window.__casa = {
      jump: (i) => { goTo(i); p = i; tour.sample(p, pose); exposure = innerExposure(); },
      renderer, walk, change, choice, scene, sun, lights,
      /** Recalcula la luz rebotada del diseño y la hora actuales: ver herramientas/hornear.mjs */
      async hornear() {
        const { hornear } = await import('./hornear.js');
        renderer.setAnimationLoop(null);
        const { house, garden, luz, glassy } = now;
        const veg = [garden.grass];
        for (const m of [...glassy, ...veg]) m.visible = false;
        for (const m of house.techo ?? []) { m.visible = true; m.material.opacity = 1; }
        roofed = null;
        setRoof(true);
        renderer.shadowMap.autoUpdate = false;
        // El cielo dibujado es más tenue que uno real: aquí pesa lo que le toca
        for (const k of ['low', 'high', 'cloud']) sky[k].value.multiplyScalar(light.cielo);
        const r = await hornear({ renderer, scene, luz, parts: house.parts });
        sky.set(choice.hora, now.d.sol?.[choice.hora]);
        const u8 = new Uint8Array(r.datos.buffer);
        let bin = '';
        for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode(...u8.subarray(i, i + 8192));
        now.mallas[choice.hora] = r.datos;
        renderer.setAnimationLoop(frame);
        return { b64: btoa(bin), sondas: r.sondas, malas: r.malas };
      },
      get busy() { return busy; }, get tour() { return tour; }, get STOPS() { return tour.stops; }, get shop() { return shop; }, get p() { return p; }, get now() { return now; },
    };
  }
}

// Deja pintar la portada antes de construir la escena
requestAnimationFrame(() => setTimeout(() => {
  init().catch((err) => {
    console.error(err);
    document.body.classList.add('no-3d');
  });
}));
