// Visor de los planos: eléctricos y de agua. Láminas, zoom, resaltado por circuito o red y PDF
import { electrico } from './electrico.js';
import * as luz from './planos.js';
import * as agua from './planos-agua.js';

const TIPOS = {
  electrico: {
    ...luz, titulo: 'Plano eléctrico', pdf: 'electricos', filtro: 'Circuito', sin: [3],
    opciones: (id) => [...electrico(id).circuitos].sort((a, b) => a.s[0] - b.s[0]).map((c) => [`${c.num}: ${c.nombre}`, c.id]),
    // Al elegir un circuito se pasa a la planta donde aparece
    ir: (v, page) => (page === 2 || page === 4 ? page : v[0] === 'L' && v !== 'LA' && v !== 'LP' ? 0 : 1),
  },
  agua: {
    ...agua, titulo: 'Plano de agua y drenaje', pdf: 'agua', filtro: 'Red', sin: [3, 4],
    opciones: () => [['Agua fría', 'F'], ['Agua caliente', 'C'], ['Aguas negras', 'N'], ['Ventilación', 'V']],
    ir: (v, page) => (page === 2 ? page : v === 'F' || v === 'C' ? 0 : 1),
  },
};

const dialog = document.querySelector('#planos');
const $ = (s) => dialog.querySelector(s);
const sheet = $('.hoja');
const select = $('select');
const ZOOM = [1, 1.4, 2, 2.8, 4, 5.6];
let id = null;
let design = null;
let tipo = 'electrico';
let page = 0;
let zoom = 0;

function size() {
  const svg = sheet.firstElementChild;
  if (!svg) return;
  // La lámina entera cabe en pantalla con zoom 1
  const cs = getComputedStyle(sheet);
  const w = sheet.clientWidth - parseFloat(cs.paddingLeft) * 2;
  const h = sheet.clientHeight - parseFloat(cs.paddingTop) * 2;
  svg.style.width = `${Math.min(w, (h * 420) / 297) * ZOOM[zoom]}px`;
  $('[data-zoom="-1"]').disabled = !zoom;
  $('[data-zoom="1"]').disabled = zoom === ZOOM.length - 1;
}
function setZoom(next) {
  const z = Math.max(0, Math.min(ZOOM.length - 1, next));
  if (z === zoom) return;
  // Mantiene en el centro lo que se está mirando
  const [cx, cy] = [(sheet.scrollLeft + sheet.clientWidth / 2) / sheet.scrollWidth, (sheet.scrollTop + sheet.clientHeight / 2) / sheet.scrollHeight];
  zoom = z;
  size();
  sheet.scrollTo(cx * sheet.scrollWidth - sheet.clientWidth / 2, cy * sheet.scrollHeight - sheet.clientHeight / 2);
}
function highlight() {
  const c = select.value;
  sheet.firstElementChild.classList.toggle('solo', !!c && !TIPOS[tipo].sin.includes(page));
  for (const g of sheet.querySelectorAll('[data-c]')) g.classList.toggle('on', g.dataset.c === c);
}
function show(i) {
  page = i;
  sheet.innerHTML = TIPOS[tipo].lamina(id, i);
  sheet.scrollTo(0, 0);
  dialog.querySelectorAll('.filtros button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  size();
  highlight();
}

function monta(t) {
  tipo = t;
  const T = TIPOS[t];
  $('.filtros').replaceChildren(...T.LAMINAS.map(([code, name], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${code} ${name}`;
    b.onclick = () => show(i);
    return b;
  }));
  for (const b of dialog.querySelectorAll('[data-tipo]')) b.setAttribute('aria-pressed', b.dataset.tipo === t);
  $('h2').textContent = `${T.titulo}: ${design.nombre.toLowerCase()}`;
  $('label span').textContent = T.filtro;
  const archivo = `planos-${T.pdf}-${id}.pdf`;
  Object.assign($('a'), { href: `/planos/${archivo}`, download: archivo });
  select.replaceChildren(new Option(t === 'agua' ? 'Todas' : 'Todos', ''), ...T.opciones(id).map(([n, v]) => new Option(n, v)));
  show(0);
}
for (const b of dialog.querySelectorAll('[data-tipo]')) b.onclick = () => monta(b.dataset.tipo);
select.onchange = () => {
  const ir = select.value ? TIPOS[tipo].ir(select.value, page) : page;
  if (ir !== page) show(ir);
  highlight();
  sheet.querySelector('.on')?.scrollIntoView({ block: 'center', inline: 'center' });
};
for (const b of dialog.querySelectorAll('[data-zoom]')) b.onclick = () => setZoom(zoom + +b.dataset.zoom);
$('[data-cerrar]').onclick = () => dialog.close();
addEventListener('resize', () => dialog.open && size());
sheet.addEventListener('wheel', (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  setZoom(zoom + (e.deltaY < 0 ? 1 : -1));
}, { passive: false });
// Arrastrar para desplazar con el ratón; en táctil ya lo hace el navegador
let from = null;
sheet.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { from = [e.clientX, e.clientY]; sheet.setPointerCapture(e.pointerId); } });
sheet.addEventListener('pointermove', (e) => {
  if (!from) return;
  sheet.scrollBy(from[0] - e.clientX, from[1] - e.clientY);
  from = [e.clientX, e.clientY];
});
for (const t of ['pointerup', 'pointercancel']) sheet.addEventListener(t, () => { from = null; });

export function openPlans(d) {
  dialog.showModal();
  if (id === d.id) return size();
  design = d;
  id = d.id;
  zoom = matchMedia('(max-width: 760px)').matches ? 2 : 0;
  monta(tipo);
}
