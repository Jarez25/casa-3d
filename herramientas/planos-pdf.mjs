// node herramientas/planos-pdf.mjs: regenera los PDF (A3) de public/planos
import {open} from './cdp.mjs';import {writeFileSync,mkdirSync} from 'node:fs';import {fileURLToPath,pathToFileURL} from 'node:url';
const R=fileURLToPath(new URL('../',import.meta.url));mkdirSync(R+'public/planos',{recursive:true});
const c=await open('about:blank',{w:1680,h:1188,port:9380});
for(const[mod,nombre,titulo]of[['planos','electricos','Planos eléctricos'],['planos-agua','agua','Planos de agua y drenaje']]){const {lamina,LAMINAS}=await import(pathToFileURL(R+`src/${mod}.js`));
for(const id of['casa','apartamento','sanjuan']){const s=LAMINAS.map((_,i)=>lamina(id,i));const html=`<!doctype html><html lang=es><meta charset=utf-8><title>${titulo}: ${id}</title><style>@page{size:420mm 297mm;margin:0}*{margin:0}svg{display:block;width:420mm;height:296.9mm;break-after:page}svg:last-child{break-after:auto}</style>${s.join('')}`;
 const f=(await c.send('Page.getFrameTree')).result.frameTree.frame.id;await c.send('Page.setDocumentContent',{frameId:f,html});
 const p=await c.send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true});writeFileSync(`${R}public/planos/planos-${nombre}-${id}.pdf`,Buffer.from(p.result.data,'base64'));}}
c.close();
