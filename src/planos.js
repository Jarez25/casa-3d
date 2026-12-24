// Láminas eléctricas en SVG, tamaño A3 (420 × 297 mm): 1 unidad = 1 mm impreso. Plantas a escala 1:75.
import { electrico } from './electrico.js';

const S75 = 1000 / 75;
const INK = '#111';
const WIRE = '#1c4fa1';
const f = (v) => +v.toFixed(2);
const num = (v, d = 0) => v.toLocaleString('es-NI', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true }).replace(/[\u00a0\u202f]/g, ' ');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const line = (x1, y1, x2, y2, w = 0.25, x = '') => `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke-width="${w}" ${x}/>`;
const path = (d, w = 0.25, x = '') => `<path d="${d}" stroke-width="${w}" ${x}/>`;
const rect = (x, y, w, h, sw = 0.25, x2 = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" stroke-width="${sw}" ${x2}/>`;
const circ = (x, y, r, sw = 0.3, x2 = 'fill="#fff"') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" stroke-width="${sw}" ${x2}/>`;
/** Texto: a = start|middle|end */
const text = (x, y, t, s = 2.4, { a = 'start', b = 0, c = INK, r = 0, halo = 0 } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${s}" text-anchor="${a}"${b ? ' font-weight="700"' : ''} fill="${c}" stroke="${halo ? '#fff' : 'none'}"${halo ? ' stroke-width=".7" paint-order="stroke" stroke-linejoin="round"' : ''}${r ? ` transform="rotate(${r} ${f(x)} ${f(y)})"` : ''}>${esc(t)}</text>`;
function wrap(t, max) {
  const out = [''];
  for (const w of t.split(' ')) (out[out.length - 1] + ' ' + w).trim().length > max ? out.push(w) : (out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim());
  return out;
}
/** Párrafos numerados; devuelve [svg, y final] */
function notes(x, y, list, max, s = 2.4) {
  let o = '';
  list.forEach((t, i) => {
    o += text(x, y, `${i + 1}.`, s);
    for (const l of wrap(t, max)) { o += text(x + 5, y, l, s); y += s * 1.4; }
    y += 0.9;
  });
  return [o, y];
}
const head = (x, y, t, w) => text(x, y, t, 3.4, { b: 1 }) + line(x, y + 1.6, x + w, y + 1.6, 0.35);

// ---------- símbolos ----------
const sym = {
  toma(x, y, n, kind = 'toma', id = '') {
    const [cx, cy] = [x + n[0] * 2.1, y + n[1] * 2.1];
    const t = [-n[1], n[0]];
    const bar = (k) => line(x + t[0] * k, y + t[1] * k, cx + n[0] * 1.5 + t[0] * k, cy + n[1] * 1.5 + t[1] * k, 0.3);
    let o = '';
    if (kind === 'esp') o = circ(cx, cy, 1.5) + path(`M${f(cx)} ${f(cy - 1.15)}l1 1.75h-2Z`, 0.1, `fill="${INK}"`) + line(x, y, cx - n[0] * 1.5, cy - n[1] * 1.5, 0.3);
    else if (kind === '240') o = circ(cx, cy, 1.7) + bar(-0.7) + bar(0) + bar(0.7);
    else if (kind === 'piso') return rect(x - 1.9, y - 1.9, 3.8, 3.8, 0.3, 'fill="#fff"') + circ(x, y, 1.4) + line(x - 0.5, y - 1.4, x - 0.5, y + 1.4, 0.3) + line(x + 0.5, y - 1.4, x + 0.5, y + 1.4, 0.3) + (id ? text(x + 2.6, y + 0.8, id, 2, { halo: 1, c: WIRE, b: 1 }) : '');
    else o = circ(cx, cy, 1.5) + bar(-0.55) + bar(0.55);
    const tag = kind === 'gfci' ? 'GFCI' : kind === 'wp' ? 'WP' : '';
    return o + (tag || id ? label(cx, cy, n, tag, id) : '');
  },
  ac: (x, y, n, id = '') => {
    const [cx, cy] = [x + n[0] * (n[0] ? 4.2 : 2.6), y + n[1] * (n[0] ? 4.2 : 2.6)];
    return line(x, y, cx, cy, 0.3) + rect(cx - 3.2, cy - 1.8, 6.4, 3.6, 0.3, 'fill="#fff"') + text(cx, cy + 0.85, 'A/A', 2.3, { a: 'middle', b: 1 }) + sym.corte(cx + (n[0] ? 0 : 5), cy + (n[0] ? 3.6 : 0)) + (id ? text(cx + n[0] * 4, cy + n[1] * 4 + 0.8, id, 2, { a: n[0] > 0 ? 'start' : n[0] < 0 ? 'end' : 'middle', c: WIRE, b: 1, halo: 1 }) : '');
  },
  corte: (x, y) => rect(x - 1.2, y - 1.2, 2.4, 2.4, 0.3, 'fill="#fff"') + line(x - 1.2, y + 1.2, x + 1.2, y - 1.2, 0.3),
  ca: (x, y, n, id = '') => circ(x + n[0] * 2.9, y + n[1] * 2.9, 2.6) + text(x + n[0] * 2.9, y + n[1] * 2.9 + 0.8, 'CA', 2.2, { a: 'middle', b: 1 }) + sym.corte(x + n[0] * 2.9 + 4.2, y + n[1] * 2.9) + (id ? text(x + n[0] * 2.9, y + n[1] * 7.6, id, 2, { a: 'middle', c: WIRE, b: 1, halo: 1 }) : ''),
  spot: (x, y) => circ(x, y, 1.45) + circ(x, y, 0.4, 0.1, `fill="${INK}"`),
  colgante: (x, y) => circ(x, y, 1.6) + line(x - 1.13, y - 1.13, x + 1.13, y + 1.13, 0.3) + line(x - 1.13, y + 1.13, x + 1.13, y - 1.13, 0.3),
  pared: (x, y, n) => line(x, y, x + n[0] * 1.2, y + n[1] * 1.2, 0.5) + circ(x + n[0] * 2.6, y + n[1] * 2.6, 1.45) + line(x + n[0] * 2.6 - 1.45, y + n[1] * 2.6, x + n[0] * 2.6 + 1.45, y + n[1] * 2.6, 0.25) + line(x + n[0] * 2.6, y + n[1] * 2.6 - 1.45, x + n[0] * 2.6, y + n[1] * 2.6 + 1.45, 0.25),
  extractor: (x, y) => rect(x - 1.7, y - 1.7, 3.4, 3.4, 0.3, 'fill="#fff"') + text(x, y + 0.8, 'EX', 2.1, { a: 'middle', b: 1 }),
  humo: (x, y) => circ(x, y, 1.9) + text(x, y + 0.75, 'DH', 2, { a: 'middle', b: 1 }),
  tablero: (x, y, n) => { const w = 5.4; const h = 1.6; return n[0] ? rect(x + (n[0] > 0 ? 0 : -h), y - w / 2, h, w, 0.3, `fill="${INK}"`) : rect(x - w / 2, y + (n[1] > 0 ? 0 : -h), w, h, 0.3, `fill="${INK}"`); },
  medidor: (x, y) => circ(x, y, 2.3) + text(x, y + 0.95, 'M', 2.7, { a: 'middle', b: 1 }),
  /** Interruptor termomagnético en vertical, de y a y+9 */
  breaker: (x, y) => line(x, y, x, y + 2.5, 0.35) + path(`M${f(x)} ${f(y + 2.5)}a2 2 0 0 1 0 4`, 0.45) + circ(x, y + 2.5, 0.4, 0.1, `fill="${INK}"`) + circ(x, y + 6.5, 0.4, 0.1, `fill="${INK}"`) + line(x, y + 6.5, x, y + 9, 0.35),
  tierra: (x, y) => line(x, y, x, y + 2, 0.4) + line(x - 2.2, y + 2, x + 2.2, y + 2, 0.45) + line(x - 1.4, y + 2.9, x + 1.4, y + 2.9, 0.45) + line(x - 0.6, y + 3.8, x + 0.6, y + 3.8, 0.45),
};
function label(cx, cy, n, tag, id) {
  const all = [tag && [tag, INK], id && [id, WIRE]].filter(Boolean);
  if (n[0]) return all.map(([t, c], i) => text(cx + n[0] * 2.1, cy + 0.7 + (i - (all.length - 1) / 2) * 2.1, t, 2, { a: n[0] > 0 ? 'start' : 'end', c, b: c === WIRE, halo: 1 })).join('');
  return all.map(([t, c], i) => text(cx, cy + (n[1] > 0 ? 3.5 + i * 2.1 : -2 - i * 2.1), t, 2, { a: 'middle', c, b: c === WIRE, halo: 1 })).join('');
}

// ---------- marco y cajetín ----------
function sheet(e, code, title, scale, body, sub = 'Instalación eléctrica residencial, 120/240 V, 1 fase, 3 hilos, 60 Hz') {
  const y = 271;
  const cell = (x, k, v, b = 0) => text(x + 2, y + 4, k, 2, { c: '#555' }) + text(x + 2, y + 9.4, v, 3.1, { b });
  const cuts = [8, 128, 222, 268, 332, 382, 412];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" font-family="Arial, Helvetica, sans-serif" fill="none" stroke="${INK}" stroke-linecap="round" role="img" aria-label="${code} ${title}">
<rect width="420" height="297" fill="#fff" stroke="none"/>${rect(8, 8, 404, 281, 0.6)}${line(8, y, 412, y, 0.6)}${cuts.slice(1, -1).map((x) => line(x, y, x, 289, 0.25)).join('')}
${cell(8, 'PROYECTO', e.nombre, 1)}${text(10, y + 14.6, sub, 2.4)}
${cell(128, 'LÁMINA', title, 1)}${text(130, y + 14.6, 'ANTEPROYECTO: no usar para construir sin revisión y firma', 2.3, { b: 1 })}
${cell(222, 'ESCALA', scale)}${text(224, y + 14.6, 'Formato A3', 2.4)}
${text(270, y + 4, 'REVISÓ (nombre y licencia)', 2, { c: '#555' })}${line(271, y + 13.5, 329, y + 13.5, 0.2)}
${cell(332, 'FECHA', '2026-12-23')}${text(384, y + 4, 'N.º', 2, { c: '#555' })}${text(397, y + 14, code, 9, { a: 'middle', b: 1 })}
${body}</svg>`;
}

// ---------- planta base ----------
/** cota y barra: dónde van las medidas y la escala gráfica, en mm; si faltan, en su sitio normal */
function base(e, ox, oy, { S = S75, cota = [oy - 14, ox - 16], barra, tramos = 5 } = {}) {
  const X = (x) => ox + x * S;
  const Y = (z) => oy + z * S;
  const segs = [];
  const wins = [];
  let doors = '';
  for (const [dir, at, a, b, ops = []] of e.MUROS) {
    const R = (p, q) => (dir === 'x' ? [X(p), Y(at) - 0.08 * S, (q - p) * S, 0.16 * S] : [X(at) - 0.08 * S, Y(p), 0.16 * S, (q - p) * S]);
    let c = a;
    for (const o of [...ops].sort((m, n) => m.a - n.a)) {
      segs.push(R(c, o.a));
      if (o.win) wins.push([R(o.a, o.b), dir]);
      c = o.b;
    }
    segs.push(R(c, b));
  }
  // Hojas: la bisagra coincide con un lado de su vano y el arco llega al otro
  for (const [x, z, w, ry] of [...e.PUERTAS, e.principal]) {
    const open = [Math.cos(ry), -Math.sin(ry)];
    let shut = null;
    for (const [dir, at, , , ops = []] of e.MUROS) for (const o of ops) {
      if (o.win) continue;
      const [p, off] = dir === 'x' ? [x, z - at] : [z, x - at];
      if (Math.abs(off) > 0.2) continue;
      const s = Math.abs(p - o.a) < 0.2 ? 1 : Math.abs(p - o.b) < 0.2 ? -1 : 0;
      if (s) shut = dir === 'x' ? [s, 0] : [0, s];
    }
    if (!shut) continue;
    const r = w * S;
    const [ax, ay, bx, by] = [X(x) + open[0] * r, Y(z) + open[1] * r, X(x) + shut[0] * r, Y(z) + shut[1] * r];
    const sweep = open[0] * shut[1] - open[1] * shut[0] > 0 ? 1 : 0;
    doors += line(X(x), Y(z), ax, ay, 0.4) + path(`M${f(ax)} ${f(ay)}A${f(r)} ${f(r)} 0 0 ${sweep} ${f(bx)} ${f(by)}`, 0.15);
  }
  const W = e.ancho * S;
  const Hh = e.fondo * S;
  const dim = (x1, y1, x2, y2, t, v) => line(x1, y1, x2, y2, 0.18) + [[x1, y1], [x2, y2]].map(([x, y]) => line(x - 1, y + 1, x + 1, y - 1, 0.35)).join('') + (v ? text(x1 - 1.2, (y1 + y2) / 2, t, 2.5, { a: 'middle', r: -90 }) : text((x1 + x2) / 2, y1 - 1.2, t, 2.5, { a: 'middle' }));
  const [sx, sy] = barra ?? [ox, oy + Hh + 17];
  const bar = [0, 1, 2, 3, 4].slice(0, tramos).map((i) => rect(sx + i * S, sy, S, 1.5, 0.2, `fill="${i % 2 ? '#fff' : INK}"`) + text(sx + i * S, sy + 4.4, i, 2.2, { a: 'middle' })).join('') + text(sx + 5 * S, sy + 4.4, '5 m', 2.2, { a: 'middle' });
  const svg = `<g stroke="#a9adb5">${e.fijos.map(([a, b, c, d]) => rect(X(a), Y(c), (b - a) * S, (d - c) * S, 0.18)).join('')}</g>
<g>${segs.map((r) => rect(...r, 0.35)).join('')}</g><g stroke="none">${segs.map((r) => rect(...r, 0, 'fill="#c6cad1"')).join('')}</g>
<g>${wins.map(([r, dir]) => rect(...r, 0.25, 'fill="#fff"') + (dir === 'x' ? line(r[0], r[1] + r[3] / 2, r[0] + r[2], r[1] + r[3] / 2, 0.2) : line(r[0] + r[2] / 2, r[1], r[0] + r[2] / 2, r[1] + r[3], 0.2))).join('')}</g>
<g stroke="#555">${doors}${(e.barandas ?? []).map(([a, b, c, d]) => line(X(a) - 0.4, Y(b), X(c) - 0.4, Y(d), 0.2) + line(X(a) + 0.4, Y(b), X(c) + 0.4, Y(d), 0.2)).join('')}</g>
${e.cuartos.map((r) => text(X(r.at[0]), Y(r.at[1]), r.n.toUpperCase(), 2.3, { a: 'middle', c: '#666', halo: 1 })).join('')}
${dim(ox, cota[0], ox + W, cota[0], `${num(e.ancho, 2)} m`)}${dim(cota[1], oy, cota[1], oy + Hh, `${num(e.fondo, 2)} m`, 1)}${bar}`;
  return { X, Y, svg };
}

/** Curva de canalización entre dos puntos */
function arc(a, b, k = 0.13) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return `M${f(a[0])} ${f(a[1])}Q${f((a[0] + b[0]) / 2 - dy * k)} ${f((a[1] + b[1]) / 2 + dx * k)} ${f(b[0])} ${f(b[1])}`;
}
const spotOf = (P, o) => { const k = o.t === 'pared' || o.t === 'toma' || o.t === 'gfci' || o.t === 'wp' || o.t === 'esp' || o.t === '240' ? 2.2 : o.t === 'ac' || o.t === 'ca' ? 3 : 0; return [P.X(o.x) + (o.n?.[0] ?? 0) * k, P.Y(o.z) + (o.n?.[1] ?? 0) * k]; };

function wiring(e, P, ids) {
  let o = '';
  // Llegada al tablero: flecha con el número de circuito
  const T = [P.X(e.tab.x), P.Y(e.tab.z)];
  const flecha = (c) => (p, rotulo) => {
    const [dx, dy] = [T[0] - p[0], T[1] - p[1]];
    const d = Math.hypot(dx, dy);
    const L = Math.min(rotulo ? 11 : 7, d * 0.62);
    const u = [dx / d, dy / d];
    const st = [p[0] + u[0] * 1.8, p[1] + u[1] * 1.8];
    const en = [st[0] + u[0] * L, st[1] + u[1] * L];
    const an = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
    const flip = Math.abs(an) > 90 ? an + 180 : an;
    const [mx, my] = [(st[0] + en[0]) / 2 - u[0], (st[1] + en[1]) / 2 - u[1]];
    return line(...st, ...en, 0.35) + path('M0 0L-2.4 .95V-.95Z', 0.1, `fill="${WIRE}" transform="translate(${f(en[0])} ${f(en[1])}) rotate(${f(an)})"`)
      + (rotulo ? `<g transform="translate(${f(mx)} ${f(my)}) rotate(${f(flip)})">${text(0, -0.8, `T1-${c.num}`, 2.1, { a: 'middle', c: WIRE, b: 1, halo: 1 })}</g>` : '');
  };
  for (const id of ids) {
    const c = e.por[id];
    const llegada = flecha(c);
    const pts = c.ruta.map((r) => spotOf(P, r));
    if (!pts.length) continue;
    let g = '';
    // Baños y exterior: cada toma apunta al tablero, para no cruzar cuartos con el trazo
    const sueltas = id === 'EX' || id === 'BA';
    if (!sueltas) for (let i = 1; i < pts.length; i++) g += path(arc(pts[i - 1], pts[i]), 0.28);
    // En iluminación sale del primer punto de techo; los de pared quedan como ramal
    const k = Math.max(0, c.ruta.findIndex((r) => r.t !== 'pared'));
    for (const p of sueltas ? pts : [pts[k]]) g += llegada(p, pts.length > 1);
    o += `<g data-c="${id}" stroke="${WIRE}">${g}</g>`;
  }
  return o;
}

function equipment(e, P) {
  const [tx, ty, mx, my] = [P.X(e.tab.x), P.Y(e.tab.z), P.X(e.med.x) + e.normalM[0] * 2.6, P.Y(e.med.z) + e.normalM[1] * 2.6];
  const n = e.normalT;
  const m = e.normalM;
  // El corte principal va junto al medidor
  const dp = m[0] ? [mx, my + 4.6] : [mx + 4.6, my];
  return `<g data-c="todo">${path(`M${f(dp[0])} ${f(dp[1])}L${f(tx)} ${f(ty)}`, 0.6, 'stroke-dasharray="2.4 1"')}${sym.tablero(tx, ty, n)}${text(tx + n[0] * 3 + (n[0] ? 0 : 0), ty + (n[1] ? n[1] * 3.4 : 0.8), 'T-1', 2.8, { a: n[0] < 0 ? 'end' : n[0] ? 'start' : 'middle', b: 1, halo: 1 })}
${sym.medidor(mx, my)}${sym.corte(...dp)}${text(mx + (m[0] ? m[0] * 3.4 : -3), my + (m[0] ? 0.8 : 1), 'MED.', 2.2, { a: m[0] > 0 ? 'start' : 'end', b: 1, halo: 1 })}${text(dp[0] + (m[0] ? m[0] * 2.4 : 2.2), dp[1] + 0.8, 'DP', 2.2, { a: m[0] < 0 ? 'end' : 'start', b: 1, halo: 1 })}</g>`;
}

function legend(x, y, rows) {
  return rows.map(([draw, t], i) => `${draw(x + 5, y + i * 7)}${text(x + 14, y + i * 7 + 0.9, t, 2.4)}`).join('');
}

const place = (e) => (e.ancho > 15 ? [30, 42] : [92, 36]);

function luces(e) {
  const P = base(e, ...place(e));
  const at = (o) => spotOf(P, o);
  let legs = '';
  let sw = '';
  for (const s of e.apagadores) {
    const [x, y] = [P.X(s.x), P.Y(s.z)];
    s.g.forEach((g, i) => {
      const c = [x + s.n[0] * (2 + i * 4.6), y + s.n[1] * (2.4 + i * 3.4)];
      const list = e.luces.filter((l) => l.g === g.id).map(at).sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1]));
      const id = e.luces.find((l) => l.g === g.id).c;
      legs += `<g data-c="${id}">${path(arc(c, list[0], 0.1), 0.22, 'stroke-dasharray="1.3 .9"')}</g>`;
      sw += `<g data-c="${id}">${text(c[0], c[1] + 1.1, 'S', 3.2, { a: 'middle', b: 1, halo: 1 })}${text(c[0] + 1.1, c[1] + 1.8, `${g.tres ? '3' : ''}${g.id}`, 2, { b: 1, halo: 1 })}</g>`;
    });
  }
  const dots = [...e.luces, ...e.humo].map((l) => {
    const [x, y] = [P.X(l.x), P.Y(l.z)];
    const [cx, cy] = at(l);
    return `<g data-c="${l.c}">${sym[l.t](x, y, l.n)}${l.g ? text(cx + 2, cy - 1.2, l.g, 2.4, { b: 1, halo: 1 }) : ''}</g>`;
  }).join('');
  const x = 312;
  const [n1, y1] = notes(x, 104, [
    'Cada luminaria lleva la letra del apagador que la controla. El arco continuo es la canalización del circuito; el discontinuo, el retorno al apagador.',
    'T1-n indica el circuito n del tablero T-1. Conductores, protección y longitudes en la lámina E-5.',
    'S3: apagador de tres vías. Llevar dos viajeros entre cada par.',
    'Neutro en todas las cajas de apagador (NEC 404.2(C)). Altura de apagadores: 1.20 m al centro.',
    'Detectores de humo a 120 V con batería e interconectados: uno por habitación, uno en el pasillo y uno en la sala. Cable de 3 hilos + tierra entre ellos.',
    ...(e.clave === 'SJ' ? ['Vivienda típica. La segunda es igual, en espejo respecto al muro medianero, con medidor y tablero propios. Los puntos sobre lavamanos quedan a 2.00 m.'] : []),
    e.clave !== 'APTO' ? 'Con cocina de gas, el detector del pasillo será combinado de humo y monóxido.' : 'Los puntos sobre lavamanos quedan a 2.00 m del piso.',
    'Canalización PVC de 1/2" salvo indicación. Todo conductor de cobre THHN/THWN-2.',
  ], 58);
  const body = P.svg + wiring(e, P, ['L1', 'L2']) + legs + dots + sw + equipment(e, P)
    + head(x, 16, 'Simbología', 94) + legend(x, 24, [
      [(a, b) => sym.spot(a, b), 'Luminaria LED empotrada, 12 W'], [(a, b) => sym.colgante(a, b), 'Luminaria colgante, 10 W'], [(a, b) => sym.pared(a, b + 2.6, [0, -1]), 'Luminaria de pared, 14 W (exterior: IP65 / WP)'],
      [(a, b) => text(a, b + 1, 'S', 3.2, { a: 'middle', b: 1 }) + text(a + 1.2, b + 1.7, 'a', 2, { b: 1 }), 'Apagador sencillo, controla el grupo «a»'], [(a, b) => text(a, b + 1, 'S', 3.2, { a: 'middle', b: 1 }) + text(a + 1.2, b + 1.7, '3a', 2, { b: 1 }), 'Apagador de tres vías'],
      [(a, b) => sym.humo(a, b), 'Detector de humo, 120 V con batería'], ...(e.luces.some((l) => l.t === 'extractor') ? [[(a, b) => sym.extractor(a, b), 'Extractor de baño, 30 W, descarga al exterior']] : []),
      [(a, b) => sym.tablero(a, b - 0.8, [0, 1]), 'Tablero de distribución T-1'], [(a, b) => sym.medidor(a - 1.5, b) + sym.corte(a + 3, b), 'Medidor (MED.) y corte principal (DP)'],
    ]) + head(x, 96, 'Notas', 94) + n1;
  return sheet(e, 'E-1', 'Planta de iluminación', '1:75', body);
}

const TIPO = { toma: 'toma', gfci: 'gfci', wp: 'wp', esp: 'esp', 240: '240', piso: 'piso' };
function tomas(e) {
  const P = base(e, ...place(e));
  const ids = e.circuitos.filter((c) => c.id !== 'L1' && c.id !== 'L2').map((c) => c.id);
  const out = e.tomas.map((o) => {
    const [x, y] = [P.X(o.x), P.Y(o.z)];
    const id = e.por[o.c].num;
    let g = TIPO[o.t] ? sym.toma(x, y, o.n, TIPO[o.t], id) : sym[o.t](x, y, o.n, id);
    if (o.nota) {
      // Los rótulos salen por el lado opuesto al símbolo, fuera del muro
      const back = o.t === 'piso' ? [0, -1] : [-o.n[0], -o.n[1]];
      const inside = o.t === 'wp';
      const k = o.t === 'piso' ? 2.8 : inside ? -9.6 : 3.2;
      g += text(x + back[0] * k, y + back[1] * k + (back[1] < 0 ? 0 : back[1] ? 1.6 : 0.7), o.nota, 1.9, { a: back[0] < 0 ? 'end' : back[0] ? 'start' : 'middle', halo: 1 });
    }
    return `<g data-c="${o.c}">${g}</g>`;
  }).join('');
  const x = 312;
  const [n1] = notes(x, 112, [
    'Tomas de pared repartidas para que ningún punto del muro quede a más de 1.80 m de una (NEC 210.52(A)). Altura: 0.40 m; en encimera, 1.05 m; en baños, 1.10 m.',
    'Tomas de 15 y 20 A a prueba de manipulación (TR). Número azul: espacio del tablero T-1.',
    'GFCI: protección en la toma o en el interruptor. WP: caja y tapa para intemperie en uso.',
    `Dos circuitos de 20 A para pequeños aparatos (T1-${e.por.CA.num} y T1-${e.por.CB.num}), exclusivos de cocina y comedor.`,
    e.clave === 'SJ' ? 'Aires acondicionados: el símbolo marca la evaporadora. Las condensadoras van en el patio, nunca en el muro medianero, cada una con su corte a la vista. Confirmar interruptor y conductor con la placa del equipo (MCA y MOCP).' : 'Aires acondicionados: corte a la vista de cada condensadora. Confirmar interruptor y conductor con la placa del equipo (MCA y MOCP).',
    (e.por.LP ? 'Calentador, lavadora y lavaplatos' : 'Calentador y lavadora') + ' son previsiones: no aparecen en el diseño original. Confirmar ubicación con el propietario.',
    ...(e.clave === 'SJ' ? [`T1-${e.por.PI.num}: bomba y luz de piscina, solo en la vivienda 2. Unión equipotencial de armadura, bomba y partes metálicas; ninguna toma a menos de 1.83 m del agua (NEC 680.22 y 680.26).`] : []),
    'Canalización PVC de 1/2" salvo indicación en E-5. El trazo muestra el orden de conexión, no la ruta exacta en obra. En baños y exterior, varias flechas con igual número son un solo circuito.',
  ], 58);
  const body = P.svg + wiring(e, P, ids) + out + equipment(e, P)
    + head(x, 16, 'Simbología', 94) + legend(x, 25, [
      [(a, b) => sym.toma(a, b + 2, [0, -1]), 'Toma doble 20 A, 120 V'], [(a, b) => sym.toma(a - 3, b + 1.8, [0, -1]) + text(a + 1, b + 0.6, 'GFCI', 2), 'Toma doble con protección GFCI'], [(a, b) => sym.toma(a - 3, b + 1.8, [0, -1]) + text(a + 1, b + 0.6, 'WP', 2), 'Toma doble exterior, GFCI, intemperie'],
      [(a, b) => sym.toma(a, b + 2, [0, -1], 'esp'), 'Toma de circuito dedicado, 120 V'], [(a, b) => sym.toma(a, b + 2, [0, -1], '240'), 'Toma 120/240 V, 4 hilos'], ...(e.tomas.some((o) => o.t === 'piso') ? [[(a, b) => sym.toma(a, b, [0, 1], 'piso'), 'Toma emergente en encimera de isla']] : []),
      [(a, b) => sym.ac(a, b - 2.6, [0, 1]), 'Aire acondicionado, 240 V, con corte a la vista'], [(a, b) => sym.ca(a, b - 2.9, [0, 1]), 'Calentador de agua, 240 V, con corte'],
      [(a, b) => sym.tablero(a, b - 0.8, [0, 1]), 'Tablero de distribución T-1'], [(a, b) => sym.medidor(a - 1.5, b) + sym.corte(a + 3, b), 'Medidor (MED.) y corte principal (DP)'],
    ]) + head(x, 104, 'Notas', 94) + n1;
  return sheet(e, 'E-2', 'Planta de tomas y equipos', '1:75', body);
}

function unifilar(e) {
  const V = e.servicio;
  let o = head(16, 18, 'Diagrama unifilar', 388);
  // Cadena de la cometida, de izquierda a derecha
  const y = 52;
  const info = (x, ls) => ls.map((t, i) => text(x, y + 15 + i * 3.6, t, 2.5, { a: 'middle', b: i === 0 })).join('');
  o += circ(34, y, 4, 0.45) + circ(39.5, y, 4, 0.45, 'fill="none"') + info(37, ['Red de la distribuidora', '120/240 V, 1 F, 3 H, 60 Hz', 'Disnorte-Dissur']);
  o += line(43.5, y, 92, y, 0.5) + text(68, y - 3, 'Acometida aérea tríplex', 2.4, { a: 'middle' }) + text(68, y + 4.4, 'a cargo de la distribuidora', 2.3, { a: 'middle' });
  o += path(`M92 ${y}q2 -6 6 -6q4 0 4 6`, 0.6) + line(92, y, 102, y, 0.5) + info(97, ['Mufa', 'Lazo de goteo']);
  o += line(102, y, 145, y, 0.5) + text(123, y - 3, `3#${V.fase} Cu THWN-2`, 2.5, { a: 'middle', b: 1 }) + text(123, y + 4.4, `en tubo de ${V.tubo}`, 2.4, { a: 'middle' });
  o += circ(150, y, 5, 0.5) + text(150, y + 1.4, 'M', 4, { a: 'middle', b: 1 }) + info(150, ['Medidor', `Base de ${V.principal > 100 ? 200 : 100} A, 4 mordazas`]);
  o += line(155, y, 186, y, 0.5);
  o += rect(186, y - 13, 44, 24, 0.35, 'stroke-dasharray="2 1.2"') + line(186, y, 200, y, 0.5) + path(`M200 ${y}a5 5 0 0 1 10 0`, 0.7) + circ(200, y, 0.6, 0.1, `fill="${INK}"`) + circ(210, y, 0.6, 0.1, `fill="${INK}"`) + line(210, y, 230, y, 0.5)
    + text(205, y - 7, `2P-${V.principal} A`, 3.2, { a: 'middle', b: 1 }) + info(203, ['Corte principal (DP), exterior', 'NEMA 3R, ≥10 kA', 'Puente neutro-tierra: solo aquí']);
  // Puesta a tierra
  o += line(228, y, 228, y + 30, 0.35) + sym.tierra(228, y + 30) + text(232, y + 30, `1#${V.electrodo} Cu a 2 varillas`, 2.5, { b: 1 }) + text(232, y + 33.6, '5/8" × 2.44 m (8 pies)', 2.4);
  o += line(230, y, 300, y, 0.5) + text(265, y - 3, `3#${V.fase} + 1#${V.tierra} T, Cu THWN-2, ${V.tubo}`, 2.5, { a: 'middle', b: 1 }) + text(265, y + 4.4, `Alimentador, ${num(V.L, 1)} m, ΔV ${num(V.caida, 2)} %`, 2.4, { a: 'middle' });
  o += path(`M300 ${y}V112`, 0.6) + text(304, y + 2, 'Tablero T-1', 3.4, { b: 1 }) + [`${e.espacios} espacios, barras de 200 A, 120/240 V`, 'Interior, barras principales sin interruptor (MLO)', 'Barra de neutro aislada; barra de tierra aparte', `Demanda: ${num(e.demanda.total)} VA, ${num(e.demanda.I, 1)} A`].map((t, i) => text(304, y + 6.6 + i * 3.7, t, 2.5)).join('');
  // Barra y derivaciones
  const all = [e.spd, ...e.circuitos].sort((a, b) => a.s[0] - b.s[0]);
  const step = 388 / all.length;
  o += rect(12, 104, 396, 158, 0.3, 'stroke-dasharray="3 1.5"') + line(18, 112, 402, 112, 1.2);
  all.forEach((c, i) => {
    const x = 16 + step * (i + 0.5);
    const ph = c.polos === 2 ? 'A-B' : e.fase(c.s[0]);
    let g = sym.breaker(x, 112) + text(x + 3.2, 117.8, `${c.polos}P`, 2.3) + text(x + 3.2, 120.6, `${c.amp}A`, 2.5, { b: 1 }) + text(x - 1.5, 116, ph, 2.2, { a: 'end' });
    if (c.polos === 2) g += line(x - 1.2, 114.6, x + 1.2, 113.4, 0.3) + line(x - 1.2, 113.8, x + 1.2, 112.6, 0.3);
    g += line(x, 121, x, 128, 0.35) + circ(x, 132, 4, 0.35) + text(x, 133, c.num, c.num.length > 3 ? 2.4 : 3, { a: 'middle', b: 1 }) + line(x, 136, x, 140, 0.35);
    const put = (dx, t, b, s = 3) => text(x + dx, 143, t, s, { r: 90, b });
    const w = wrap(c.nombre, 44);
    g += put(2.4 - (w.length < 2 ? 1.2 : 0), w[0], 1) + (w[1] ? put(-1.4, w[1], 1) : '') + put(w.length < 2 ? -3.2 : -5.2, `${c.conductor}, ${c.tubo}`, 0, 2.8);
    g += text(x, 243, c.va ? num(c.va) : '-', 2.5, { a: 'middle', b: 1 }) + text(x, 246.6, 'VA', 2.1, { a: 'middle' }) + text(x, 252, c.prot === 'Normal' ? 'TM' : c.prot.replace('+', ' + ').split(' + ')[0], 2.2, { a: 'middle' }) + (c.prot.includes('+') ? text(x, 255, '+ GFCI', 2.2, { a: 'middle' }) : '');
    o += `<g data-c="${c.id}">${g}</g>`;
  });
  o += text(16, 260, 'TM: termomagnético. AFCI: contra falla de arco. GFCI: contra falla a tierra. Interruptores de ≥10 kA; confirmar la corriente de falla disponible con la distribuidora.', 2.3);
  return sheet(e, 'E-3', 'Diagrama unifilar', 'Sin escala', o);
}

function cometida(e) {
  const V = e.servicio;
  const g = 186; // nivel de piso
  const m = 26; // mm por metro
  const Y = (h) => g - h * m;
  const x = 74;
  const callout = (tx, ty, ax, ay, ls, a = 'start') => line(ax, ay, tx + (a === 'end' ? 1.5 : -1.5), ty - 1, 0.18) + circ(ax, ay, 0.45, 0.1, `fill="${INK}"`) + ls.map((t, i) => text(tx, ty + i * 3.5, t, 2.5, { a, b: i === 0 })).join('');
  const dimv = (dx, h0, h1, t) => line(dx, Y(h0), dx, Y(h1), 0.18) + [h0, h1].map((h) => line(dx - 1, Y(h) + 1, dx + 1, Y(h) - 1, 0.35)).join('') + text(dx - 1.3, (Y(h0) + Y(h1)) / 2, t, 2.5, { a: 'middle', r: -90 });
  let o = head(16, 18, 'Cometida, medidor y puesta a tierra (elevación)', 236);
  // Muro y terreno
  o += rect(52, Y(2.75), 150, 2.75 * m, 0.4, 'fill="#eef0f3"') + line(14, g, 250, g, 0.7) + Array.from({ length: 39 }, (_, i) => line(16 + i * 6, g, 13 + i * 6, g + 3, 0.18)).join('');
  // Mástil, mufa y acometida
  o += rect(x - 0.9, Y(3.75), 1.8, 3.75 * m - 1.62 * m, 0.4, 'fill="#fff"') + path(`M${x - 0.9} ${Y(3.75)}q-1 -5 3 -6q4 0 4.5 4l-5.7 2`, 0.4, 'fill="#fff"');
  o += path(`M${x + 5} ${Y(3.82)}q6 8 10 -3`, 0.4) + path(`M${x + 15} ${Y(3.9)}Q${x + 70} ${Y(3.95)} 214 ${Y(4.35)}`, 0.5) + circ(x + 15, Y(3.92), 0.8, 0.3);
  for (const h of [2.55, 3.1]) o += line(x - 2.6, Y(h), x + 2.6, Y(h), 0.6);
  // Medidor y corte
  o += rect(x - 5.5, Y(1.86), 11, 0.5 * m, 0.45, 'fill="#fff"') + circ(x, Y(1.66), 3.7, 0.4) + text(x, Y(1.66) + 1.1, 'M', 3.2, { a: 'middle', b: 1 });
  o += line(x + 5.5, Y(1.5), x + 16, Y(1.5), 1) + rect(x + 16, Y(1.86), 10, 0.62 * m, 0.45, 'fill="#fff"') + rect(x + 19.5, Y(1.66), 3, 6, 0.4) + text(x + 21, Y(1.72), `${V.principal} A`, 2.2, { a: 'middle', b: 1 });
  // Alimentador al tablero, al otro lado del muro
  o += path(`M${x + 26} ${Y(1.6)}H${x + 66}`, 0.6, 'stroke-dasharray="2.4 1"') + rect(x + 66, Y(1.95), 14, 0.95 * m, 0.45, 'stroke-dasharray="2 1"') + text(x + 73, Y(1.5), 'T-1', 3.4, { a: 'middle', b: 1 }) + text(x + 73, Y(1.35), '(interior)', 2.2, { a: 'middle' });
  // Tierra
  const rx = x + 21;
  o += path(`M${rx} ${Y(1.24)}V${g + 5}H${rx + 52}`, 0.45, `stroke="${WIRE}"`);
  for (const k of [0, 52]) o += rect(rx + k - 4, g + 1, 8, 8, 0.35) + rect(rx + k - 0.7, g + 5, 1.4, 2.44 * m, 0.35, 'fill="#ddd"');
  o += line(rx, g + 40, rx + 52, g + 40, 0.18) + line(rx - 1, g + 41, rx + 1, g + 39, 0.35) + line(rx + 51, g + 41, rx + 53, g + 39, 0.35) + text(rx + 26, g + 38.6, '≥ 1.80 m', 2.5, { a: 'middle' });
  o += dimv(28, 0, 3.6, '≥ 3.00 m al punto más bajo del lazo') + dimv(42, 0, 1.66, '1.50 a 1.80 m al centro');
  o += callout(120, Y(3.35), x + 3, Y(3.9), ['Mufa y lazo de goteo', 'Mufa por encima del remate de la acometida']);
  o += callout(120, Y(2.95), x + 0.9, Y(2.8), [`Bajada en tubo de ${V.tubo}, IMC si soporta la acometida`, `3#${V.fase} Cu THWN-2, dos abrazaderas como mínimo`]);
  o += callout(56, Y(1.02), x - 3, Y(1.36), ['Medidor', 'Base y ubicación según', 'Disnorte-Dissur']);
  o += callout(x + 30, Y(2.2), x + 26, Y(1.82), [`Corte principal 2P-${V.principal} A, NEMA 3R`, 'Rótulo: DESCONEXIÓN DE EMERGENCIA, CORTE PRINCIPAL']);
  o += callout(x + 34, Y(0.82), x + 40, Y(1.58), [`Alimentador: 3#${V.fase} + 1#${V.tierra} T, ${V.tubo}`, `${num(V.L, 1)} m, ΔV ${num(V.caida, 2)} %`]);
  o += callout(x + 34, Y(0.45), rx, Y(0.6), [`Conductor al electrodo: 1#${V.electrodo} Cu, continuo, sin empalmes`]);
  o += callout(170, g + 24, rx + 52, g + 28, ['Dos varillas de acero cobrizado', '5/8" × 2.44 m (8 pies), en caja', 'de registro']);
  // Detalle de conexión
  const dx = 268;
  o += head(dx, 18, 'Conexión de neutro y tierra', 136);
  o += rect(dx + 4, 30, 50, 60, 0.4) + text(dx + 29, 28, 'DP (exterior)', 2.8, { a: 'middle', b: 1 }) + rect(dx + 82, 30, 50, 60, 0.4) + text(dx + 107, 28, 'T-1 (interior)', 2.8, { a: 'middle', b: 1 });
  const bar = (bx, by, t) => rect(bx, by, 26, 3, 0.35, 'fill="#e4e7ec"') + text(bx + 13, by + 6.4, t, 2.3, { a: 'middle' });
  [36, 41].forEach((yy, i) => { o += line(dx + 10, yy, dx + 24, yy, 0.6) + path(`M${dx + 24} ${yy}a3 2.4 0 0 1 6 0`, 0.6) + line(dx + 30, yy, dx + 124, yy, 0.6) + text(dx + 8.5, yy + 0.8, `L${i + 1}`, 2.4, { a: 'end' }); });
  o += bar(dx + 14, 54, 'Neutro') + bar(dx + 14, 72, 'Tierra') + bar(dx + 96, 54, 'Neutro (aislado)') + bar(dx + 96, 72, 'Tierra (al gabinete)');
  o += line(dx + 40, 55.5, dx + 96, 55.5, 0.6) + line(dx + 40, 73.5, dx + 96, 73.5, 0.6, `stroke="${WIRE}"`) + path(`M${dx + 18} 57V72`, 1.1, `stroke="${WIRE}"`) + text(dx + 20.5, 67.6, 'Puente principal', 2.2, { b: 1, halo: 1 });
  o += line(dx + 38, 75, dx + 38, 96, 0.5, `stroke="${WIRE}"`) + sym.tierra(dx + 38, 96) + text(dx + 43, 97, `1#${V.electrodo} Cu a varillas`, 2.4) + text(dx + 68, 53.6, 'N', 2.5, { a: 'middle', b: 1 }) + text(dx + 68, 71.6, 'T', 2.5, { a: 'middle', b: 1 });
  const [n1] = notes(dx, 120, [
    'Neutro y tierra se unen una sola vez, en el corte principal. En T-1 van separados: no instalar el tornillo de unión.',
    'Medir la resistencia de puesta a tierra. Con una sola varilla debe ser ≤ 25 Ω; si no se mide, instalar las dos (NEC 250.53(A)(2)).',
    'Unir al mismo sistema la tubería metálica de agua, la de gas y las estructuras metálicas, si existen (NEC 250.104).',
    'Altura libre de la acometida: 3.00 m sobre zonas de peatones, 3.70 m sobre entrada de vehículos y 5.50 m sobre calle (NEC 230.24(B)). La distribuidora puede pedir más.',
    'Espacio de trabajo frente a T-1 y al corte: 0.76 m de ancho, 0.90 m de fondo y 2.00 m de alto, siempre despejado (NEC 110.26).',
    'Protector contra sobretensiones tipo 2 en los espacios 1 y 3 de T-1, con conductores lo más cortos posible (NEC 230.67).',
    'Rotular el tablero con el directorio de la lámina E-5.',
    'Altura del medidor, tipo de base, mufa y recorrido de la acometida: confirmar con Disnorte-Dissur antes de comprar materiales.',
  ], 80, 2.6);
  o += head(dx, 112, 'Notas', 136) + n1;
  return sheet(e, 'E-4', 'Cometida y puesta a tierra', 'Sin escala', o);
}

function cargas(e) {
  const V = e.servicio;
  const q = e.demanda;
  let o = head(16, 18, 'Cuadro de cargas del tablero T-1', 268);
  const cols = [['Esp.', 0], ['Circuito', 13], ['Polos', 101, 1], ['A', 112, 1], ['Protección', 119], ['Conductor Cu', 145], ['Tubo', 175], ['Fase A', 200, 2], ['Fase B', 216, 2], ['Amp.', 229, 2], ['Long. m', 246, 2], ['ΔV %', 260, 2]];
  const x0 = 18;
  const al = (k) => (k === 2 ? 'end' : k === 1 ? 'middle' : 'start');
  o += rect(16, 23, 268, 6.6, 0.2, 'fill="#e4e7ec"') + cols.map(([t, x, k]) => text(x0 + x, 27.4, t, 2.4, { a: al(k), b: 1 })).join('');
  const all = [e.spd, ...e.circuitos].sort((a, b) => a.s[0] - b.s[0]);
  const h = Math.min(7.6, 178 / (all.length + 2));
  let y = 29.6;
  for (const c of all) {
    const A = c.polos === 2 ? c.va / 2 : e.fase(c.s[0]) === 'A' ? c.va : 0;
    const B = c.va - A;
    const vals = [c.num, c.nombre, c.polos, c.amp, c.prot === 'Normal' ? 'Termomagnética' : c.prot.replace('+', ' + '), c.conductor, c.tubo, A ? num(A) : '', B ? num(B) : '', c.I ? num(c.I, 1) : '', c.len ? num(c.len, 1) : '', c.va ? num(c.caida, 2) : ''];
    o += `<g data-c="${c.id}">${cols.map(([, x, k], i) => text(x0 + x, y + h * 0.66, vals[i], 2.45, { a: al(k), b: i === 0 })).join('')}${line(16, y + h, 284, y + h, 0.12)}</g>`;
    y += h;
  }
  const libres = [];
  for (let i = 1; i <= e.espacios; i++) if (!e.slots[i]) libres.push(i);
  o += text(x0, y + h * 0.66, `${libres.length} espacios libres de ${e.espacios}`, 2.45) + line(16, y + h, 284, y + h, 0.3);
  y += h;
  const des = (Math.abs(e.suma.A - e.suma.B) / Math.max(e.suma.A, e.suma.B)) * 100;
  o += text(x0, y + h * 0.66, 'Carga conectada (VA)', 2.6, { b: 1 }) + text(x0 + 200, y + h * 0.66, num(e.suma.A), 2.6, { a: 'end', b: 1 }) + text(x0 + 216, y + h * 0.66, num(e.suma.B), 2.6, { a: 'end', b: 1 }) + text(x0 + 222, y + h * 0.66, `Desbalance ${num(des, 1)} %`, 2.4);
  o += rect(16, 23, 268, y + h - 23, 0.35);
  const yf = y + h + 7;
  o += [`Longitud: recorrido estimado hasta la última toma. ΔV: caída acumulada con la carga repartida entre las tomas; criterio ≤ 3 % en derivados.`, 'Carga por toma de uso general: 180 VA. En pequeños aparatos y lavadora: 1,500 VA. Interruptores HACR para los aires acondicionados.', '#n: calibre AWG. T: conductor de tierra. Protección: puede ser combinada en el interruptor o GFCI en la primera toma, según el fabricante.'].map((t, i) => text(16, yf + i * 3.8, t, 2.4)).join('');
  // Demanda
  const cx = 294;
  o += head(cx, 18, 'Demanda (NEC 220, parte III)', 112);
  let cy = 26;
  const row = (t, v, b = 0) => { o += text(cx, cy, t, 2.5, { b }) + text(cx + 112, cy, v, 2.5, { a: 'end', b }); cy += 4.9; };
  row(`Iluminación general: ${num(e.area, 1)} m² × 33 VA`, `${num(q.general)} VA`);
  row('Pequeños aparatos: 2 × 1,500 VA', '3,000 VA');
  row('Lavandería', '1,500 VA');
  row('Subtotal', `${num(q.base)} VA`, 1);
  row('Primeros 3,000 VA al 100 %', '3,000 VA');
  row(`Resto: ${num(q.base - 3000)} VA al 35 %`, `${num(q.demG - 3000)} VA`);
  o += line(cx, cy - 3.4, cx + 112, cy - 3.4, 0.15);
  row('Demanda general', `${num(q.demG)} VA`, 1);
  row(`Aparatos fijos: ${num(q.fijas)} VA al ${q.fF * 100} %`, `${num(q.fijas * q.fF)} VA`);
  if (q.coccion) row(e.clave === 'CASA' ? 'Horno, 100 % de placa' : 'Cocina eléctrica (tabla 220.55, columna C)', `${num(q.coccion)} VA`);
  row('Aire acondicionado, 100 %', `${num(q.aires)} VA`);
  row('25 % del motor mayor', `${num(q.motor)} VA`);
  o += line(cx, cy - 3.4, cx + 112, cy - 3.4, 0.3);
  row('Demanda total', `${num(q.total)} VA`, 1);
  row(`Corriente: ${num(q.total)} / 240 V`, `${num(q.I, 1)} A`, 1);
  row('Interruptor principal', `2P-${V.principal} A`, 1);
  row('Reserva sobre la demanda', `${num((V.principal / q.I - 1) * 100)} %`);
  // Directorio: posición física en el tablero
  cy += 4;
  o += head(cx, cy, 'Directorio del tablero', 112);
  cy += 6;
  const rh = Math.min(5.4, (264 - cy) / 20);
  const corto = (c) => (c ? c.nombre.replace(/^Iluminación: .*exterior$/, 'Luces: área social y exterior').replace(/^Iluminación: .*/, 'Luces: habitaciones y baños').replace('Pequeños aparatos', 'Peq. aparatos').replace(/ \((previst|encend)[^)]*\)/, '').replace('Protector contra sobretensiones (DPS tipo 2)', 'DPS tipo 2').replace(/,? \d+ 000 BTU\/h/, '').replace('Aire acond.', 'A/A').replace('y comedor', 'y com.').replace('cocina, isla y com.', 'cocina e isla').replace('Cocina de gas y campana', 'Cocina de gas, campana') : '');
  for (let r = 0; r < 20; r++) {
    const yy = cy + r * rh;
    const [L, R] = [e.slots[r * 2 + 1], e.slots[r * 2 + 2]];
    const cellT = (c, x, a) => (c ? `<g data-c="${c.id}">${text(x, yy + rh * 0.7, `${corto(c)}`, 2.1, { a })}</g>` : text(x, yy + rh * 0.7, 'libre', 2.1, { a, c: '#777' }));
    o += line(cx, yy, cx + 112, yy, 0.1) + cellT(L, cx + 1, 'start') + cellT(R, cx + 111, 'end') + text(cx + 50, yy + rh * 0.7, r * 2 + 1, 2.2, { a: 'middle', b: 1 }) + text(cx + 56, yy + rh * 0.7, r % 2 ? 'B' : 'A', 2.2, { a: 'middle', c: '#555' }) + text(cx + 62, yy + rh * 0.7, r * 2 + 2, 2.2, { a: 'middle', b: 1 });
  }
  o += rect(cx, cy, 112, rh * 20, 0.35) + [46, 53.5, 58.5, 66].map((k) => line(cx + k, cy, cx + k, cy + rh * 20, 0.15)).join('');
  return sheet(e, 'E-5', 'Cuadro de cargas y demanda', 'Sin escala', o);
}

export { INK, f, num, line, path, rect, circ, text, wrap, notes, head, sheet, base, legend };
export const LAMINAS = [['E-1', 'Iluminación', luces], ['E-2', 'Tomas y equipos', tomas], ['E-3', 'Unifilar', unifilar], ['E-4', 'Cometida y tierra', cometida], ['E-5', 'Cargas y tablero', cargas]];
export const lamina = (id, i) => LAMINAS[i][2](electrico(id));
