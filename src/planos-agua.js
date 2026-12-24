// Láminas hidrosanitarias en SVG, tamaño A3 (420 × 297 mm): 1 unidad = 1 mm impreso.
import { APARATOS, PEND, PULG, TERRENO, VMAX, sanitario } from './sanitario.js';
import { INK, base, circ, f, head, legend, line, notes, num, path, rect, sheet, text } from './planos.js';

const FRIA = '#1c4fa1';
const CAL = '#b3261e';
const NEG = '#6b3f1d';
const VEN = '#2c7a4b';
const SUB = 'Instalación hidrosanitaria residencial: agua potable, aguas negras y ventilación';
const TRAZO = { fria: `stroke="${FRIA}"`, caliente: `stroke="${CAL}" stroke-dasharray="3 .9 .7 .9"`, negras: `stroke="${NEG}"`, vent: `stroke="${VEN}" stroke-dasharray="1.6 1"` };
const poli = (pts, w, x) => path(`M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}`, w, `stroke-linejoin="round" ${x}`);
const cota = (y) => `${y > 0 ? '+' : y < 0 ? '−' : ''}${num(Math.abs(y), 2)}`;

/** Coloca rótulos donde no tapen a otros ni a los símbolos */
function rotulador(limite) {
  const cajas = [];
  const choca = (b) => cajas.reduce((s, c) => s + Math.max(0, Math.min(b[2], c[2]) - Math.max(b[0], c[0])) * Math.max(0, Math.min(b[3], c[3]) - Math.max(b[1], c[1])) * (c[4] ?? 1), 0) + (b[0] < limite[0] || b[2] > limite[2] || b[1] < limite[1] || b[3] > limite[3] ? 99 : 0);
  const caja = (x, y, w, h, a) => { const x0 = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x; return [x0, y - h * 0.8, x0 + w, y + h * 0.25]; };
  return {
    ocupa: (x0, y0, x1, y1, peso) => cajas.push([Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), peso]),
    /** Un trazo pesa poco: el rótulo puede tocarlo si no hay otro sitio */
    trazo(pts) { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5) || 1; for (let k = 0; k < n; k++) { const p = [a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n]; cajas.push([p[0] - 0.6, p[1] - 0.6, p[0] + 0.6, p[1] + 0.6, 0.35]); } } },
    pon(t, s, sitios, o = {}) {
      const w = t.length * s * 0.62;
      let mejor = null;
      for (const [x, y, a = 'start'] of sitios) { const b = caja(x, y, w, s, a); const v = choca(b); if (!mejor || v < mejor.v - 0.01) mejor = { v, x, y, a, b }; if (v === 0) break; }
      cajas.push(mejor.b);
      return text(mejor.x, mejor.y, t, s, { a: mejor.a, halo: 1, ...o });
    },
  };
}
const alrededor = (x, y, r = 2.4) => [[x + r, y + 0.8], [x - r, y + 0.8, 'end'], [x, y - r, 'middle'], [x, y + r + 1.6, 'middle'], [x + r * 0.8, y - r * 0.7], [x - r * 0.8, y - r * 0.7, 'end'], [x + r * 0.8, y + r * 0.7 + 1.4], [x - r * 0.8, y + r * 0.7 + 1.4, 'end'], [x + r * 2.6, y + 0.8], [x - r * 2.6, y + 0.8, 'end'], [x, y - r * 2.4, 'middle'], [x, y + r * 2.4 + 1.6, 'middle']];
/** Sitios a lo largo de un trazo, primero en el tramo más largo */
function junto(pts) {
  const o = [];
  const segs = pts.slice(1).map((b, i) => [pts[i], b]).sort((p, q) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]));
  for (const [a, b] of segs) for (const k of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    const [x, y] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    if (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])) o.push([x, y - 1, 'middle'], [x, y + 2.7, 'middle']); else o.push([x + 1, y + 0.8], [x - 1, y + 0.8, 'end']);
  }
  return o;
}

const sym = {
  aparato: (x, y, c = INK) => circ(x, y, 0.9, 0.3, `fill="${c}" stroke="${c}"`),
  valvula: (x, y, v) => (v ? path(`M${f(x - 1)} ${f(y - 1.6)}h2l-2 3.2h2Z`, 0.3, `fill="#fff" stroke="${INK}"`) : path(`M${f(x - 1.6)} ${f(y - 1)}v2l3.2 -2v2Z`, 0.3, `fill="#fff" stroke="${INK}"`)),
  medidor: (x, y) => rect(x - 2.6, y - 1.9, 5.2, 3.8, 0.35, `fill="#fff" stroke="${INK}"`) + text(x, y + 0.95, 'M', 2.7, { a: 'middle', b: 1 }),
  calentador: (x, y) => circ(x, y, 2.4, 0.35, `fill="#fff" stroke="${INK}"`) + text(x, y + 0.8, 'CA', 2.2, { a: 'middle', b: 1 }),
  caja: (x, y) => rect(x - 2, y - 2, 4, 4, 0.4, `fill="#fff" stroke="${INK}"`) + line(x - 2, y - 2, x + 2, y + 2, 0.2, `stroke="${INK}"`),
  trampa: (x, y) => rect(x - 2, y - 2, 4, 4, 0.4, `fill="#fff" stroke="${INK}"`) + line(x, y - 2, x, y + 1, 0.4, `stroke="${INK}"`),
  registro: (x, y) => circ(x, y, 1.5, 0.35, `fill="#fff" stroke="${INK}"`) + circ(x, y, 0.5, 0.1, `fill="${INK}"`),
  vent: (x, y) => circ(x, y, 1.5, 0.45, `fill="#fff" stroke="${VEN}"`) + line(x - 1.05, y - 1.05, x + 1.05, y + 1.05, 0.3, `stroke="${VEN}"`) + line(x - 1.05, y + 1.05, x + 1.05, y - 1.05, 0.3, `stroke="${VEN}"`),
  flecha: (x, y, an, c) => path('M1.5 0L-1.3 1.05V-1.05Z', 0.1, `fill="${c}" stroke="none" transform="translate(${f(x)} ${f(y)}) rotate(${f(an)})"`),
};
const nodoSym = (n, x, y) => (n.t === 'CR' ? sym.caja(x, y) : n.t === 'TG' ? sym.trampa(x, y) : n.t === 'TR' ? sym.registro(x, y) : '');

const COL = 324;
function planta(h) {
  const S = 1000 / h.esc;
  const [ox, oy] = h.origen;
  return base({ ...h, cuartos: [] }, ox, oy, { S, cota: [oy + h.cota.ancho * S, ox + h.cota.fondo * S], barra: [COL, 258], tramos: h.esc < 60 ? 4 : 5 });
}
const LIM = [9, 9, 320, 270];
/** Muros como estorbo leve, para que los rótulos busquen sitio limpio */
function muros(h, P, R) {
  const [cz, cx] = [P.Y(h.cota.ancho), P.X(h.cota.fondo)];
  R.trazo([[P.X(0), cz], [P.X(h.ancho), cz]]);
  R.trazo([[cx, P.Y(0)], [cx, P.Y(h.fondo)]]);
  for (const [dir, at, a, b] of h.MUROS) R.trazo((dir === 'x' ? [[a, at], [b, at]] : [[at, a], [at, b]]).map(([x, z]) => [P.X(x), P.Y(z)]));
}
const cuartos = (h, P, R) => h.cuartos.map((r) => { const [x, y] = [P.X(r.at[0]), P.Y(r.at[1])]; return R.pon(r.n.toUpperCase(), 2.3, [0, 4, -4, 8, -8, 12].flatMap((d) => [0, 6, -6].map((k) => [x + k, y + d, 'middle'])), { c: '#666' }); }).join('');
// Llaves de paso: por baño y en la cocina. Con número, a esos metros del final del tramo, para que quede en un muro y no bajo el piso
const LLAVES = { casa: [['f6'], ['f9', 0.42], ['FR'], ['CA']], apartamento: [['f4b'], ['f6'], ['FR'], ['CA']], sanjuan: [['f1', 0.42], ['FR', 0.42]] };

function agua(h) {
  const P = planta(h);
  const R = rotulador(LIM);
  const xy = (p) => [P.X(p[0]), P.Y(p[1])];
  let tubos = '';
  let marcas = '';
  muros(h, P, R);
  const todos = [['fria', 'F'], ['caliente', 'C']].flatMap(([k, c]) => Object.values(h[k]).map((n) => ({ n, k, c })));
  for (const { n } of todos) { if (n.a) R.trazo(n.pts.map(xy)); if (n.t !== 'y') { const [x, y] = xy([n.x, n.z]); const r = n.t === 'MED' || n.t === 'CA' ? 2.6 : 1.1; R.ocupa(x - r, y - r, x + r, y + r); } }
  for (const [k, c] of [['fria', 'F'], ['caliente', 'C']]) {
    let g = '';
    for (const n of Object.values(h[k])) if (n.a) g += poli(n.pts.map(xy), n.dn >= 1 ? 0.75 : n.dn > 0.5 ? 0.6 : 0.42, TRAZO[k]);
    for (const n of Object.values(h[k])) if (APARATOS[n.t] && n.t !== 'CA') g += sym.aparato(...xy([n.x, n.z]), k === 'fria' ? FRIA : CAL);
    tubos += `<g data-c="${c}">${g}</g>`;
  }
  for (const [id, fin] of LLAVES[h.id]) {
    let p = h.fria[id].pts.map(xy);
    if (fin) { // recorta un trozo corto alrededor del punto pedido
      const r = p; // los puntos van del aparato hacia atrás
      let d = fin * (1000 / h.esc);
      for (let i = 1; i < r.length; i++) { const L = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); if (d <= L) { const [u, v] = [(r[i][0] - r[i - 1][0]) / L, (r[i][1] - r[i - 1][1]) / L]; const c = [r[i - 1][0] + u * d, r[i - 1][1] + v * d]; p = [[c[0] + u, c[1] + v], [c[0] - u, c[1] - v]]; break; } d -= L; }
    }
    const i = p.slice(1).reduce((b, q, k) => (Math.hypot(q[0] - p[k][0], q[1] - p[k][1]) > Math.hypot(p[b + 1][0] - p[b][0], p[b + 1][1] - p[b][1]) ? k : b), 0);
    const [x, y] = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    marcas += sym.valvula(x, y, Math.abs(p[i][0] - p[i + 1][0]) < 0.1);
    R.ocupa(x - 1.7, y - 1.7, x + 1.7, y + 1.7);
  }
  const [vx, vy] = xy([h.fria.V.x, h.fria.V.z]);
  const [mx, my] = xy([h.fria.M.x, h.fria.M.z]);
  const [cx, cy] = xy([(h.fria.CA.x + h.caliente.CA.x) / 2, h.fria.CA.z]);
  marcas += sym.valvula(vx, vy, 1) + sym.medidor(mx, my) + sym.calentador(cx, cy);
  R.ocupa(cx - 3, cy - 3, cx + 3, cy + 3);
  marcas += R.pon('MEDIDOR 3/4"', 2.2, alrededor(mx, my, 3.4), { b: 1 }) + R.pon('LP', 2.2, alrededor(vx, vy, 2.4), { b: 1 });
  let rot = cuartos(h, P, R);
  for (const n of Object.values(h.fria)) if (APARATOS[n.t] && n.t !== 'CA') { const [x, y] = xy([n.x, n.z]); rot += R.pon(n.t, 2.3, alrededor(x, y, 1.9), { b: 1 }); }
  for (const { n, k, c } of todos) if (n.a && n.L - (APARATOS[n.t] ? APARATOS[n.t].h + 0.3 : 0) > 0.55) rot += `<g data-c="${c}">${R.pon(PULG[n.dn], 2, junto(n.pts.map(xy)), { c: k === 'fria' ? FRIA : CAL, b: 1 })}</g>`;
  const o = P.svg + tubos + marcas + rot
    + head(COL, 16, 'Simbología', 82) + legend(COL, 24, [
      [(a, b) => line(a - 5, b, a + 6, b, 0.6, TRAZO.fria), 'Agua fría, PVC'], [(a, b) => line(a - 5, b, a + 6, b, 0.6, TRAZO.caliente), 'Agua caliente, CPVC'],
      [(a, b) => sym.medidor(a, b), 'Medidor, en caja'], [(a, b) => sym.valvula(a, b), 'Llave de paso (LP: general)'], [(a, b) => sym.calentador(a, b), h.id === 'sanjuan' ? 'Calentador de paso, previsto' : 'Calentador de agua, previsto'],
      [(a, b) => sym.aparato(a, b, FRIA), 'Salida de agua en muro'],
    ]) + text(COL, 69, `IN inodoro · LV lavamanos · FR fregadero`, 2.3) + text(COL, 72.6, `${h.id === 'apartamento' ? 'DU ducha · TI tina' : 'DU ducha'} · LA lavadora · GR grifo de manguera`, 2.3)
    + head(COL, 82, 'Notas', 82) + notes(COL, 89, [
      'Tubería bajo piso a 0.30 m; sube por muro hasta cada salida. El trazo se separa para leerlo: en obra, fría y caliente van a 0.15 m entre ejes.',
      'Agua fría: PVC SDR 13.5 en 1/2" y SDR 17 en los demás. Agua caliente: CPVC SDR 11, aislado. Pegamento propio de cada material.',
      `Alturas de salida: ${['IN', 'LV', 'FR', 'LA'].map((k) => `${k} ${num(APARATOS[k].h, 2)}`).join(', ')}; llave de ducha 1.10 y regadera 2.10 m.`,
      'Llave angular en inodoro, lavamanos y fregadero. Agua caliente siempre a la izquierda.',
      'Llaves de paso en caja con tapa, en muro o en el exterior; nunca bajo piso cerrado.',
      'Calentador: llave en la entrada y válvula de alivio (T&P) con descarga visible.',
      'Grifos de manguera con rompedor de vacío. Donde agua y desagüe se crucen, el agua va arriba.',
      'Prueba: 7 kg/cm² (100 psi) durante 2 h sin pérdida, antes de cerrar muros y pisos. Luego lavar y desinfectar.',
      h.id === 'sanjuan' ? 'Vivienda típica: la segunda es igual, en espejo, con medidor propio. La piscina se llena con grifo; una toma fija necesita válvula antirretorno.' : 'Medidor y acometida: ubicación por confirmar con ENACAL.',
    ], 58, 2.3)[0];
  return sheet(h, 'H-1', 'Planta de agua potable', `1:${h.esc}`, o, SUB);
}

function drenaje(h) {
  const P = planta(h);
  const R = rotulador(LIM);
  const xy = (p) => [P.X(p[0]), P.Y(p[1])];
  muros(h, P, R);
  const todos = Object.values(h.negras);
  for (const n of todos) { if (n.a) R.trazo(n.pts.map(xy)); if (n.t !== 'y') { const [x, y] = xy([n.x, n.z]); R.ocupa(x - 2, y - 2, x + 2, y + 2); } }
  for (const v of h.ventila) { const [x, y] = xy([v.x, v.z]); R.ocupa(x - 1.7, y - 1.7, x + 1.7, y + 1.7); }
  let tubos = '';
  let flechas = '';
  for (const n of h.desague) {
    const p = n.pts.map(xy);
    tubos += poli(p, n.dn >= 4 ? 1 : 0.6, TRAZO.negras);
    const i = p.slice(1).reduce((b, q, k) => (Math.hypot(q[0] - p[k][0], q[1] - p[k][1]) > Math.hypot(p[b + 1][0] - p[b][0], p[b + 1][1] - p[b][1]) ? k : b), 0);
    const [a, b] = [p[i], p[i + 1]];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 7) flechas += sym.flecha(a[0] + (b[0] - a[0]) * 0.72, a[1] + (b[1] - a[1]) * 0.72, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, NEG);
  }
  const ap = todos.filter((n) => APARATOS[n.t]).map((n) => sym.aparato(...xy([n.x, n.z]), NEG)).join('');
  const cajas = h.cajas.map((n) => nodoSym(n, ...xy([n.x, n.z]))).join('');
  let vent = '';
  let rot = cuartos(h, P, R);
  for (const v of h.ventila) { const p = xy([v.x, v.z]); const l = v.sirve[0].n; vent += line(...p, ...xy([l.x, l.z]), 0.45, TRAZO.vent) + sym.vent(...p); }
  for (const n of h.cajas) { const [x, y] = xy([n.x, n.z]); const s = `${n.id} f ${cota(n.y)}`; rot += R.pon(s, 2.2, alrededor(x, y, 3), { b: 1 }); }
  for (const v of h.ventila) rot += `<g data-c="V">${R.pon(`${v.id} 2"`, 2.1, alrededor(...xy([v.x, v.z]), 2.3), { c: VEN, b: 1 })}</g>`;
  for (const n of todos) if (APARATOS[n.t]) rot += R.pon(n.t, 2.3, alrededor(...xy([n.x, n.z]), 1.9), { b: 1 });
  for (const n of h.desague) if (n.L > 0.6) rot += `<g data-c="N">${R.pon(n.L > 1.8 ? `${PULG[n.dn]} 2 %` : PULG[n.dn], 2, junto(n.pts.map(xy)), { c: NEG, b: 1 })}</g>`;
  const [rx, ry] = xy([h.negras.RED.x, h.negras.RED.z]);
  rot += sym.flecha(rx, ry, 90, NEG) + R.pon('A LA RED PÚBLICA', 2.2, [[rx + 2.4, ry + 0.8], [rx - 2.4, ry + 0.8, 'end']], { b: 1 });
  const o = P.svg + `<g data-c="N">${tubos}${flechas}${ap}</g><g data-c="V">${vent}</g>${cajas}${rot}`
    + head(COL, 16, 'Simbología', 82) + legend(COL, 24, [
      [(a, b) => line(a - 5, b, a + 6, b, 0.9, TRAZO.negras), 'Aguas negras, PVC sanitario'], [(a, b) => sym.vent(a, b), 'Ventilación, sube al techo'],
      [(a, b) => sym.caja(a, b), 'Caja de registro (CR), 0.60 × 0.60 m'], [(a, b) => sym.trampa(a, b), 'Trampa de grasa (TG)'], ...(h.cajas.some((c) => c.t === 'TR') ? [[(a, b) => sym.registro(a, b), 'Tapón de registro en piso (TR), 4"']] : []),
      [(a, b) => sym.aparato(a, b, NEG), 'Desagüe de aparato, con sifón'],
    ]) + text(COL, 67.5, `f: cota de fondo del tubo. Piso 0.00; terreno ${cota(TERRENO)}`, 2.3)
    + text(COL, 71.1, `IN inodoro · LV lavamanos · FR fregadero`, 2.3) + text(COL, 74.7, `${h.id === 'apartamento' ? 'DU ducha · TI tina' : 'DU ducha'} · LA lavadora`, 2.3)
    + head(COL, 83, 'Notas', 82) + notes(COL, 90, [
      'Pendiente de 2 % en todo el recorrido. Mínimo permitido: 2 % hasta 2 1/2" y 1 % en 3" y 4" (IPC 704.1).',
      'Si un ramal llega a la caja más alto que el canal, bajarlo con codo junto al muro de la caja.',
      'Uniones en Y o T sanitaria con codo de 45°. No usar T recta ni codo de 90° acostado.',
      'Cada baño usa ventilación húmeda: el tubo sube tras el lavamanos y ventila todo el grupo (IPC 912).',
      'La ventilación sube vertical y sale al menos 0.15 m sobre el techo, a 3 m de ventanas o tomas de aire.',
      'La trampa de grasa recibe solo el fregadero. Limpiarla cada mes.',
      'Las aguas de lluvia y de piscina no se conectan a esta red.',
      'Prueba: llenar con 3 m de agua durante 15 min sin fugas, antes de tapar.',
      ...(h.id === 'sanjuan' ? ['El lote no tiene pasillo lateral: el colector pasa bajo la sala. Colocarlo antes de fundir el piso, sin uniones de más.'] : []),
      `Antes de excavar, medir la profundidad de la red: el tubo sale con fondo en ${cota(h.negras.RED.y)}. Si la red está más alta o no hay, ver H-5.`,
    ], 58, 2.3)[0];
  return sheet(h, 'H-2', 'Planta de aguas negras y ventilación', `1:${h.esc}`, o, SUB);
}

// ---------- isométricos ----------
function isometrico(h) {
  const dibuja = (segs, tags, caja, lim) => {
    const iso = ([x, y, z]) => [(x - z) * 0.866, (x + z) * 0.5 - y];
    const all = segs.flatMap((s) => s.p.map(iso));
    const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
    const k = Math.min(caja[2] / (x1 - x0), caja[3] / (y1 - y0));
    const at = (p) => { const [u, v] = iso(p); return [caja[0] + (caja[2] - (x1 - x0) * k) / 2 + (u - x0) * k, caja[1] + (caja[3] - (y1 - y0) * k) / 2 + (v - y0) * k]; };
    const R = rotulador(lim);
    let o = '';
    const pp = segs.map((s) => ({ ...s, q: s.p.map(at) }));
    for (const s of pp) { R.trazo(s.q); o += `<g data-c="${s.c}">${poli(s.q, s.w, TRAZO[s.k])}</g>`; }
    for (const t of tags) { const [x, y] = at(t.p); o += t.sym ? t.sym(x, y) : `<g data-c="${t.c}">${sym.aparato(x, y, t.color)}</g>`; R.ocupa(x - (t.r ?? 1.1), y - (t.r ?? 1.1), x + (t.r ?? 1.1), y + (t.r ?? 1.1)); }
    for (const t of tags) o += R.pon(t.t, 2.2, alrededor(...at(t.p), t.r ? t.r + 0.9 : 1.9), { b: 1 });
    for (const s of pp) if (s.t) o += `<g data-c="${s.c}">${R.pon(s.t, 1.9, junto(s.largo ? s.q.slice(0, s.largo) : s.q), { c: s.col, b: 1 })}</g>`;
    return o;
  };
  const B = -0.3;
  const segs = [];
  const tags = [];
  for (const [k, c, col] of [['fria', 'F', FRIA], ['caliente', 'C', CAL]]) for (const n of Object.values(h[k])) {
    const alto = APARATOS[n.t] ? APARATOS[n.t].h : B;
    // La caliente va un poco más arriba, para que no se encime en el dibujo
    const y = k === 'fria' ? B : B + 0.12;
    if (n.a) segs.push({ p: [...(alto > B ? [[n.x, alto, n.z]] : []), ...n.pts.map(([x, z]) => [x, y, z])], k, c, col, w: n.dn >= 1 ? 0.75 : n.dn > 0.5 ? 0.6 : 0.42, t: n.L > 0.7 ? PULG[n.dn] : '' });
    else if (n.t === 'CA') segs.push({ p: [[n.x, alto, n.z], [n.x, y, n.z]], k, c, col, w: 0.6 });
    if (n.t === 'CA') { if (k === 'fria') tags.push({ p: [(n.x + h.caliente.CA.x) / 2, alto, n.z], t: 'Calentador', sym: sym.calentador, r: 2.6 }); } else if (n.t === 'MED') tags.push({ p: [n.x, B, n.z], t: 'Medidor', sym: sym.medidor, r: 2.6 }); else if (n.t === 'VAL') tags.push({ p: [n.x, B, n.z], t: 'LP', sym: (x, y2) => sym.valvula(x, y2), r: 1.6 }); else if (APARATOS[n.t] && k === 'fria') tags.push({ p: [n.x, alto, n.z], t: n.t, c, color: col });
    else if (APARATOS[n.t]) tags.push({ p: [n.x, alto, n.z], t: '', c, color: col });
  }
  const sd = [];
  const td = [];
  const nv = 1.5; // profundidad exagerada, para que se vea la pendiente
  for (const n of Object.values(h.negras)) {
    const boca = n.t === 'LV' || n.t === 'FR' ? 0.5 : n.t === 'LA' ? 0.8 : 0;
    const sig = h.negras[n.a];
    if (sig) {
      const L = n.L || 1;
      let s = 0;
      const p = n.pts.map(([x, z], i) => { if (i) s += Math.hypot(x - n.pts[i - 1][0], z - n.pts[i - 1][1]); return [x, (n.y - s * PEND) * nv, z]; });
      if (L && sig.y * nv < p.at(-1)[1] - 0.05) p.push([sig.x, sig.y * nv, sig.z]); // caída dentro de la caja
      sd.push({ p: APARATOS[n.t] ? [[n.x, boca, n.z], ...p] : p, k: 'negras', c: 'N', col: NEG, w: n.dn >= 4 ? 1 : 0.6, t: n.L > 0.7 ? PULG[n.dn] : '' });
    }
    if (APARATOS[n.t]) td.push({ p: [n.x, boca, n.z], t: n.t, c: 'N', color: NEG }); else if (n.t !== 'y' && n.t !== 'RED') td.push({ p: [n.x, n.y * nv, n.z], t: n.id, sym: (x, y) => nodoSym(n, x, y), r: 2 }); else if (n.t === 'RED') td.push({ p: [n.x, n.y * nv, n.z], t: 'A la red', sym: (x, y) => sym.flecha(x, y, 150, NEG), r: 1.6 });
  }
  for (const v of h.ventila) { const l = v.sirve[0].n; sd.push({ p: [[v.x, h.techo + 0.15, v.z], [v.x, 0.5, v.z], [l.x, 0.5, l.z]], k: 'vent', c: 'V', col: VEN, w: 0.5 }); td.push({ p: [v.x, h.techo + 0.15, v.z], t: `${v.id} 2"`, sym: sym.vent, r: 1.6 }); }
  const o = head(16, 18, 'Agua fría y caliente', 190) + dibuja(segs, tags, [24, 34, 172, 214], [9, 22, 209, 262])
    + line(210, 14, 210, 262, 0.2) + head(216, 18, 'Aguas negras y ventilación', 188) + dibuja(sd, td, [226, 34, 170, 214], [212, 22, 411, 262])
    + text(16, 266, 'IN inodoro · LV lavamanos · DU ducha · TI tina · FR fregadero · LA lavadora · GR grifo de manguera · LP llave de paso general', 2.2)
    + text(216, 266, 'CR caja de registro · TG trampa de grasa · TR tapón de registro. Profundidades exageradas 1.5 veces; cotas en H-2.', 2.2);
  return sheet(h, 'H-3', 'Isométricos', 'Sin escala', o, SUB);
}

// ---------- detalles ----------
function detalles(h) {
  const G = 'fill="#c6cad1"';
  const tierra = (x0, x1, y) => line(x0, y, x1, y, 0.5) + Array.from({ length: Math.floor((x1 - x0) / 6) }, (_, i) => line(x0 + 3 + i * 6, y, x0 + i * 6, y + 2.6, 0.18)).join('');
  const nota = (x, y, tx, ty, t, sub, a = 'start') => line(x, y, tx + (a === 'end' ? 1 : -1), ty - 0.8, 0.18) + circ(x, y, 0.45, 0.1, `fill="${INK}"`) + text(tx, ty, t, 2.4, { b: 1, a }) + (sub ? [].concat(sub).map((s, i) => text(tx, ty + 3.4 * (i + 1), s, 2.3, { a })).join('') : '');
  const cv = (x1, y1, x2, y2) => line(x1, y1, x2, y2, 0.2) + [[x1, y1], [x2, y2]].map(([x, y]) => line(x - 0.9, y + 0.9, x + 0.9, y - 0.9, 0.35)).join('');
  let o = head(16, 18, '1. Caja de registro', 188);
  { // corte, 1:12.5 aprox.
    const [x, y] = [58, 42];
    o += tierra(24, x - 4, y) + tierra(x + 60, 142, y);
    o += rect(x - 4, y - 2, 64, 4.6, 0.35, 'fill="#e4e7ec"') + line(x + 22, y - 3.4, x + 34, y - 3.4, 0.6) + line(x + 24, y - 3.4, x + 24, y - 2, 0.4) + line(x + 32, y - 3.4, x + 32, y - 2, 0.4);
    o += rect(x - 4, y + 2.6, 8, 48, 0.35, G) + rect(x + 52, y + 2.6, 8, 48, 0.35, G) + rect(x - 8, y + 50.6, 72, 7, 0.35, G);
    o += path(`M${x + 4} ${y + 40}Q${x + 14} ${y + 41} ${x + 19} ${y + 45}M${x + 52} ${y + 41}Q${x + 42} ${y + 42} ${x + 37} ${y + 45.6}`, 0.35) + path(`M${x + 4} ${y + 40}V${y + 50.6}H${x + 52}V${y + 41}Q${x + 42} ${y + 42} ${x + 37} ${y + 45.6}L${x + 19} ${y + 45}Q${x + 14} ${y + 41} ${x + 4} ${y + 40}Z`, 0.2, G);
    o += rect(x - 26, y + 35.4, 32, 8, 0.4, 'fill="#fff"') + rect(x + 50, y + 36.4, 30, 8, 0.4, 'fill="#fff"') + sym.flecha(x - 14, y + 39.4, 1, NEG) + sym.flecha(x + 70, y + 40.4, 1, NEG);
    o += cv(x + 4, y + 22, x + 52, y + 22) + text(x + 28, y + 20.6, '0.60 m libre', 2.4, { a: 'middle' });
    o += nota(x + 28, y, 150, 34, 'Tapa de concreto de 0.07 m', ['Sellada y con agarradera, al nivel del terreno']) + nota(x + 56, y + 14, 150, 50, 'Muro de bloque o concreto', ['Repello fino por dentro, esquinas redondeadas']) + nota(x + 44, y + 43.4, 150, 66, 'Media caña de 4"', ['Lados con caída de 10 % hacia el canal']) + nota(x + 58, y + 54, 150, 82, 'Fondo de concreto de 0.10 m', ['La salida va 2 cm más baja que la entrada']);
    o += text(24, y + 48, 'Entrada', 2.3) + text(x + 64, y + 48.5, 'Salida', 2.3);
  }
  o += head(16, 116, '2. Trampa de grasa', 188);
  {
    const [x, y] = [58, 138];
    o += tierra(24, x - 4, y) + tierra(x + 68, 136, y) + rect(x - 4, y - 2, 72, 4.6, 0.35, 'fill="#e4e7ec"');
    o += rect(x - 4, y + 2.6, 6, 44, 0.35, G) + rect(x + 62, y + 2.6, 6, 44, 0.35, G) + rect(x - 8, y + 46.6, 80, 7, 0.35, G);
    o += rect(x + 2, y + 16, 60, 30.6, 0.1, 'fill="#e6eef8" stroke="none"') + line(x + 2, y + 16, x + 62, y + 16, 0.35, `stroke="${FRIA}"`) + rect(x + 2, y + 13.6, 40, 2.4, 0.1, 'fill="#e2c98a" stroke="none"');
    o += rect(x + 41, y + 6, 3, 30, 0.3, G);
    o += path(`M${x - 24} ${y + 9}H${x + 11}V${y + 26}H${x + 7}V${y + 13}H${x - 24}`, 0.4, 'fill="#fff"') + path(`M${x + 90} ${y + 14}H${x + 53}V${y + 34}H${x + 57}V${y + 18}H${x + 90}`, 0.4, 'fill="#fff"') + sym.flecha(x - 12, y + 11, 0, NEG) + sym.flecha(x + 80, y + 16, 0, NEG);
    o += nota(x + 26, y + 14.8, 152, y + 1, 'La grasa flota y se retira', ['cada mes, con la basura']) + nota(x + 42.5, y + 30, 152, y + 13, 'Pantalla: el agua pasa por debajo') + nota(x + 55, y + 32, 152, y + 24, 'Salida sumergida de 2"', ['5 cm más baja que la entrada']) + nota(x + 30, y + 40, 152, y + 38, 'Volumen útil: 60 L o más', ['0.60 × 0.40 × 0.30 m de agua']);
    o += text(24, y + 20, 'Del fregadero', 2.3) + text(x + 70, y + 24, `A ${h.negras[h.negras.TG.a].id}`, 2.3);
  }
  o += head(16, 212, '3. Acometida y medidor', 188);
  {
    const y = 232;
    o += tierra(24, 78, y) + tierra(116, 200, y) + rect(78, y - 1.4, 38, 3, 0.35, 'fill="#e4e7ec"') + rect(78, y + 1.6, 3, 18, 0.3, G) + rect(113, y + 1.6, 3, 18, 0.3, G);
    o += path(`M24 ${y + 24}H60V${y + 11}H172V${y + 24}H200`, 0.7, TRAZO.fria) + sym.medidor(97, y + 11) + sym.valvula(88, y + 11) + sym.valvula(107, y + 11) + sym.valvula(140, y + 11);
    o += text(26, y + 29, 'Red pública', 2.3) + text(97, y + 23.5, 'Caja con medidor de 3/4" y dos llaves', 2.3, { a: 'middle' }) + text(140, y + 7.6, 'LP', 2.3, { a: 'middle', b: 1 }) + text(200, y + 29, `A la vivienda, ${PULG[h.servicio.dn]}`, 2.3, { a: 'end' }) + text(128, y + 32, 'El sitio y el tipo de caja los define ENACAL.', 2.3, { a: 'middle' });
  }
  o += line(210, 14, 210, 262, 0.2) + head(216, 18, `4. Desagüe y ventilación de un baño (${h.ventila.find((v) => v.sirve.length > 1).id})`, 188);
  {
    const piso = 150;
    o += rect(222, 40, 150, 4, 0.35, G) + rect(222, piso, 150, 4, 0.35, G) + rect(262, 44, 5, piso - 44, 0.3, G);
    // tubo de ventilación dentro del muro
    o += path(`M264.5 28V${piso + 14}`, 1.4, `stroke="#fff"`) + path(`M264.5 28V118`, 0.9, TRAZO.vent) + path(`M264.5 118V${piso + 14}`, 1, TRAZO.negras);
    o += path(`M262 29h5M261 26.4l3.5 -2.4l3.5 2.4`, 0.35);
    // lavamanos y sifón
    o += path('M268 100h26q-2 9 -10 9h-6q-8 0 -10 -9Z', 0.4, 'fill="#fff"') + path('M281 109v7q0 4 -3.4 4t-3.4 -4v-1q0 -2.6 -3 -2.6H264.5', 0.9, TRAZO.negras);
    o += text(298, 104, 'Lavamanos', 2.3);
    // inodoro y ducha
    o += path(`M306 ${piso}v-9q-6 -2 -7 -9h24q0 8 -8 10v8Z`, 0.4, 'fill="#fff"') + rect(318, piso - 34, 7, 17, 0.4, 'fill="#fff"') + text(311, piso - 37, 'Inodoro', 2.3, { a: 'middle' });
    o += line(350, piso - 60, 350, piso - 20, 0.4) + path(`M350 ${piso - 60}h-9v3`, 0.4) + line(337.5, piso - 57, 344.5, piso - 57, 0.7) + rect(334, piso - 2, 26, 2, 0.3, 'fill="#fff"') + text(356, piso - 54, 'Ducha', 2.3);
    // ramal con pendiente
    const yb = (x) => piso + 14 + (x - 264.5) * 0.045;
    o += path(`M264.5 ${f(yb(264.5))}L398 ${f(yb(398))}`, 1.2, TRAZO.negras) + path(`M311 ${piso + 4}V${f(yb(311))}`, 1.2, TRAZO.negras) + path(`M345 ${piso}v5q0 4 3 4t3 -4q0 -2.4 2.6 -2.4q2.6 0 2.6 3V${f(yb(356))}`, 0.9, TRAZO.negras) + sym.flecha(384, yb(384), 2.6, NEG);
    o += nota(264.5, 27, 276, 28, 'Salida al menos 0.15 m sobre el techo', ['Con malla contra insectos; sellar el paso con botaguas']) + nota(264.5, 74, 276, 74, 'Ventilación de 2", vertical', ['Horizontal solo a 0.15 m o más sobre el borde del aparato']);
    o += nota(274.2, 119.6, 256, 126, 'Sifón: sello de agua', ['de 5 a 10 cm'], 'end') + nota(290, yb(290), 280, 182, 'Ramal ventilado, 2 %', ['El aire que baja por el lavamanos protege', 'los sifones de la ducha y del inodoro'], 'start') + text(372, yb(372) + 7, 'A la caja de registro', 2.3, { a: 'middle' });
    o += text(216, 200, 'Distancia del sifón a la tubería ventilada (IPC 909.1)', 2.6, { b: 1 });
    let y = 206;
    const col = [216, 252, 296, 340, 376];
    o += ['Ventilación', 'Aparato', 'Sifón', 'Distancia', 'Máximo'].map((t, i) => text(col[i], y, t, 2.3, { b: 1 })).join('') + line(216, y + 1.4, 404, y + 1.4, 0.3);
    for (const v of h.ventila) for (const s of v.sirve) { y += 4.3; o += [v.id, `${s.n.id}: ${APARATOS[s.n.t].n.toLowerCase().replace(' (prevista)', '')}`, s.max ? PULG[APARATOS[s.n.t].sifon] : 'propio', s.dist < 0.05 ? 'en el muro' : `${num(s.dist, 2)} m`, s.max ? `${num(s.max, 2)} m` : 'sin límite'].map((t, i) => text(col[i], y, t, 2.3)).join(''); }
  }
  return sheet(h, 'H-4', 'Detalles constructivos', 'Sin escala', o, SUB);
}

// ---------- cálculo ----------
function calculo(h) {
  const tabla = (x, y, w, cols, filas, alto = 4.15) => {
    let o = rect(x, y, w, 5.4, 0.25, 'fill="#e4e7ec"');
    const celda = (t, [cx, a = 'start'], yy, b) => text(x + cx, yy, t, 2.15, { a, b });
    o += cols.map((c) => celda(c[0], c.slice(1), y + 3.7, 1)).join('');
    filas.forEach((r, i) => { const yy = y + 5.4 + i * alto; o += r.map((t, k) => celda(t, cols[k].slice(1), yy + 2.95, r.b)).join('') + line(x, yy + alto, x + w, yy + alto, 0.1); });
    const fin = y + 5.4 + filas.length * alto;
    return [o + rect(x, y, w, fin - y, 0.3), fin];
  };
  const de = (n) => (n.t === 'VAL' ? 'LP' : n.t === 'MED' ? 'Medidor' : n.par ?? n.id);
  const filas = h.tramos.map((n) => [n.mat === 'PVC' ? 'Fría' : 'Caliente', `${de(n.red[n.a])} → ${de(n)}`, num(n.u, 1), num(n.q, 2), PULG[n.dn], num(n.v, 2), num(n.L, 1), num(n.hf, 2)]);
  const alto = Math.min(4.15, (258 - 27.4) / filas.length);
  let o = head(16, 17, 'Agua potable: tramos', 128);
  const [t1, fin1] = tabla(16, 22, 128, [['Red', 1.5], ['Tramo', 19], ['UC', 56, 'end'], ['L/s', 70, 'end'], ['Diám.', 76], ['m/s', 99, 'end'], ['L (m)', 112, 'end'], ['hf (m)', 126, 'end']], filas, alto);
  o += t1 + text(16, fin1 + 4, `UC: unidades de consumo. hf: pérdida, con 25 % por accesorios. Velocidad máxima: ${num(VMAX, 1)} m/s. Nodos: f fría, c caliente.`, 2);

  const x2 = 152;
  o += head(x2, 17, 'Aguas negras: tramos', 124);
  const nom = (n) => (n.t === 'RED' ? 'Red' : n.id);
  const [t2, fin2] = tabla(x2, 22, 124, [['Tramo', 1.5], ['UD', 41, 'end'], ['Diám.', 47], ['Máx. UD', 73, 'end'], ['L (m)', 87, 'end'], ['Fondo inicial', 105, 'end'], ['Final', 122, 'end']],
    h.desague.map((n) => [`${nom(n)} → ${nom(h.negras[n.a])}`, num(n.ud), PULG[n.dn], num(n.max), num(n.L, 1), cota(n.y), cota(n.y - n.L * PEND)]));
  o += t2 + text(x2, fin2 + 4, 'UD: unidades de descarga (IPC 709.1). Máximos: IPC 710.1. Pendiente 2 %.', 2);
  o += head(x2, fin2 + 13, 'Cajas y registros', 124);
  const [t3, fin3] = tabla(x2, fin2 + 18, 124, [['Id.', 1.5], ['Tipo', 14], ['Fondo', 87, 'end'], ['Profundidad', 122, 'end']], h.cajas.map((n) => [n.id, { CR: 'Caja de registro', TG: 'Trampa de grasa', TR: 'Tapón de registro en piso' }[n.t], cota(n.y), n.t === 'TR' ? 'desde piso' : `${num(n.hondo, 2)} m`]));
  o += t3 + text(x2, fin3 + 4, `Profundidad: del terreno (${cota(TERRENO)}) al fondo del tubo de salida.`, 2);

  const x3 = 284;
  const w = 122;
  o += head(x3, 17, 'Demanda y presión', w);
  let y = 25;
  const row = (t, v, b = 0) => { o += text(x3, y, t, 2.4, { b }) + text(x3 + w, y, v, 2.4, { a: 'end', b }); y += 4.5; };
  const cuenta = {};
  for (const n of Object.values(h.fria)) if (APARATOS[n.t] && n.t !== 'CA') cuenta[n.t] = (cuenta[n.t] ?? 0) + 1;
  for (const [t, k] of Object.entries(cuenta)) if (APARATOS[t].uc[2]) row(`${APARATOS[t].n}: ${k} × ${num(APARATOS[t].uc[2], 1)} UC`, num(k * APARATOS[t].uc[2], 1));
  row('Total de unidades de consumo', num(h.servicio.u, 1), 1);
  row('Caudal máximo probable, con un grifo de manguera', `${num(h.servicio.q, 2)} L/s`);
  row('Acometida', `PVC ${PULG[h.servicio.dn]}, ${num(h.servicio.v, 2)} m/s`, 1);
  y += 1.5;
  const c = h.critica;
  row(`Punto más exigente: ${de(c.n)}, agua ${c.agua}`, '');
  row('Presión en la salida', `${num(c.res, 1)} m`);
  row('Altura, desde la tubería', `${num(c.h, 1)} m`);
  row('Pérdida en tuberías', `${num(c.f, 1)} m`);
  row('Medidor de 3/4" y calentador (estimado)', `${num(h.medidor + c.cal, 1)} m`);
  row('Presión necesaria en la acometida', `${num(c.H, 0)} m (${num(c.H * 1.422, 0)} psi)`, 1);
  y += 1;
  const parr = (l, max = 78) => { const [t, fin] = notes(x3, y, l, max, 2.3); o += t; y = fin; };
  parr(['Medir la presión de la red en hora pico. Si es menor, o si el servicio se corta, instalar cisterna y bomba con tanque hidroneumático.', `Reserva para un día: ${num(h.diario)} L (${h.personas} personas × 150 L, dato por confirmar).`]);
  y += 5;
  o += head(x3, y, 'Materiales principales', w); y += 7;
  const m = Object.entries(h.metros);
  const mitad = Math.ceil(m.length / 2);
  m.forEach(([k, v], i) => { const col = i < mitad ? 0 : 63; const yy = y + (i % mitad) * 4.2; o += text(x3 + col, yy, k, 2.3) + text(x3 + col + 58, yy, `${num(v, 1)} m`, 2.3, { a: 'end' }); });
  y += mitad * 4.2 + 1;
  o += text(x3, y, 'Longitud medida en el plano, sin desperdicio. Sumar 10 % al comprar.', 2.1); y += 9;
  o += head(x3, y, 'Si no hay red de alcantarillado', w); y += 7;
  parr([`Fosa séptica de ${h.dorm > 2 ? '3,800 L (1,000 gal)' : '2,850 L (750 gal)'} o más para ${h.dorm} dormitorios, como tamaño de partida, con campo o pozo de absorción.`, 'El campo o pozo se dimensiona con una prueba de infiltración del suelo. Los retiros a pozos, linderos y casa los fija la norma local.']);
  y += 4;
  o += head(x3, y, 'Base de cálculo', w); y += 7;
  parr(['IPC 2021: unidades (E103.3 y 709.1), caudales, diámetros, ventilación y pendientes. Pérdidas con Hazen-Williams, C = 150.', 'Confirmar con ENACAL y la alcaldía los requisitos locales de acometida, descarga y permisos.', ...(h.id === 'sanjuan' ? ['Datos de una vivienda. El dúplex necesita dos acometidas de agua y dos descargas.'] : [])]);
  return sheet(h, 'H-5', 'Cálculo y materiales', 'Sin escala', o, SUB);
}

export const LAMINAS = [['H-1', 'Agua potable', agua], ['H-2', 'Aguas negras', drenaje], ['H-3', 'Isométricos', isometrico], ['H-4', 'Detalles', detalles], ['H-5', 'Cálculo', calculo]];
export const lamina = (id, i) => LAMINAS[i][2](sanitario(id));
