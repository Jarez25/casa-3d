// Modo caminar: WASD/flechas + arrastrar para mirar; en táctil, palanca + arrastrar.
const RADIUS = 0.24;
const SPEED = 2.3;
const KEYS = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createWalk({ canvas, stick }) {
  let colliders = [];
  let area = [0, 0, 0, 0]; // [x0, x1, z0, z1] por donde se puede andar
  const st = { on: false, x: 0, z: 0, yaw: 0, pitch: 0 };
  const held = new Set();
  const joy = { x: 0, y: 0, id: null };
  let look = null;

  addEventListener('keydown', (e) => {
    if (!st.on || !KEYS[e.code]) return;
    held.add(e.code);
    e.preventDefault();
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (e) => {
    if (!st.on || look) return;
    look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!look || e.pointerId !== look.id) return;
    const k = e.pointerType === 'touch' ? 0.0055 : 0.0038;
    st.yaw += (e.clientX - look.x) * k;
    st.pitch = Math.max(-1.2, Math.min(1.2, st.pitch + (e.clientY - look.y) * k));
    look.x = e.clientX;
    look.y = e.clientY;
  });
  const endLook = (e) => { if (look?.id === e.pointerId) look = null; };
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);

  const knob = stick.firstElementChild;
  const moveJoy = (e) => {
    const r = stick.getBoundingClientRect();
    const m = r.width / 2;
    let x = (e.clientX - r.left - m) / m;
    let y = (e.clientY - r.top - m) / m;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    joy.x = x;
    joy.y = -y;
    knob.style.transform = `translate(${x * m * 0.6}px, ${y * m * 0.6}px)`;
  };
  const endJoy = (e) => {
    if (e && e.pointerId !== joy.id) return;
    joy.x = joy.y = 0;
    joy.id = null;
    knob.style.transform = '';
  };
  stick.addEventListener('pointerdown', (e) => {
    joy.id = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    moveJoy(e);
  });
  stick.addEventListener('pointermove', (e) => e.pointerId === joy.id && moveJoy(e));
  stick.addEventListener('pointerup', endJoy);
  stick.addEventListener('pointercancel', endJoy);

  const free = (x, z) =>
    x > area[0] && x < area[1] && z > area[2] && z < area[3] &&
    !colliders.some((c) => {
      const dx = x - Math.max(c.x0, Math.min(x, c.x1));
      const dz = z - Math.max(c.z0, Math.min(z, c.z1));
      return dx * dx + dz * dz < RADIUS * RADIUS;
    });

  return {
    state: st,
    free,
    setWorld(list, limits) {
      colliders = list;
      area = limits;
    },
    start(x, z, yaw) {
      Object.assign(st, { on: true, x, z, yaw, pitch: -0.08 });
    },
    stop() {
      st.on = false;
      held.clear();
      look = null;
      joy.id = null;
      endJoy();
    },
    update(dt) {
      let mx = joy.x;
      let my = joy.y;
      for (const k of held) {
        mx += KEYS[k][0];
        my += KEYS[k][1];
      }
      const len = Math.hypot(mx, my);
      if (len < 0.05) return;
      const s = (SPEED * dt) / Math.max(1, len);
      const c = Math.cos(st.yaw);
      const n = Math.sin(st.yaw);
      const dx = (mx * c - my * n) * s;
      const dz = (-mx * n - my * c) * s;
      // Ejes por separado: al rozar un muro se desliza en vez de frenar
      if (free(st.x + dx, st.z)) st.x += dx;
      if (free(st.x, st.z + dz)) st.z += dz;
    },
  };
}
