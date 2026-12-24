// Calcula la luz que rebota en cada cuarto y la guarda en public/luz.
// Hay que repetirlo si cambian muros, muebles, focos o el sol: node herramientas/hornear.mjs [diseño[:hora] …]
// Necesita el servidor de desarrollo: npx vite --port 5199 --strictPort
import { mkdirSync, writeFileSync } from 'node:fs';
import { open } from './cdp.mjs';

const args = process.argv.slice(2);
const HORAS = ['dia', 'atardecer', 'noche'];
const lista = (args.length ? args : ['casa', 'apartamento', 'sanjuan']).flatMap((a) => { const [d, h] = a.split(':'); return (h ? [h] : HORAS).map((k) => [d, k]); });
mkdirSync('public/luz', { recursive: true });
const port = 9400 + Math.floor(Math.random() * 400);
const c = await open(`http://localhost:5199/?diseno=${lista[0][0]}&hora=${lista[0][1]}`, { port });
try {
  for (const [d, h] of lista) {
    await c.until('window.__casa && !__casa.busy && document.body.classList.contains("ready")', 90000);
    await c.ev(`(async () => { await __casa.change('diseno', '${d}'); await __casa.change('hora', '${h}'); })()`);
    const t = Date.now();
    const r = await c.ev('__casa.hornear()');
    writeFileSync(`public/luz/${d}-${h}.bin`, Buffer.from(r.b64, 'base64'));
    console.log(d, h, `${r.sondas} sondas, ${r.malas} dentro de muebles,`, ((Date.now() - t) / 1000).toFixed(1), 's');
  }
} finally {
  await c.close();
}
