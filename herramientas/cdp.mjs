// Lanza Chrome sin interfaz y expone ayudas mínimas de CDP
import { spawn } from 'node:child_process'; import { existsSync, writeFileSync, mkdtempSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os';
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function open(url,{w=1360,h=800,mobile=false,port=9333,reduce=false}={}){
 const exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
 const proc=spawn(exe,['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${mkdtempSync(join(tmpdir(),'casa-'))}`,'--use-angle=d3d11','--no-first-run','about:blank'],{stdio:'ignore'});
 let t; for(let i=0;i<60;i++){try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');if(t)break;}catch{} await sleep(200);}
 const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
 let id=0;const wait=new Map(),errors=[];
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){wait.get(d.id)?.(d);wait.delete(d.id);}else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description);else if(d.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(d.params.type))errors.push(d.params.args.map(a=>a.value??a.description).join(' '));};
 const send=(method,params={})=>new Promise(r=>{wait.set(++id,r);ws.send(JSON.stringify({id,method,params}));});
 await send('Page.enable');await send('Runtime.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:mobile?2:1,mobile});
 if(mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 if(reduce)await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await send('Page.navigate',{url});
 const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw Error(JSON.stringify(r.result.exceptionDetails).slice(0,400));return r.result.result.value;};
 const until=async(e,ms=45000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await ev(e))return true;}catch{}await sleep(100);}throw Error('tiempo agotado: '+e);};
 const shot=async f=>{const r=await send('Page.captureScreenshot',{format:'jpeg',quality:82});writeFileSync(f,Buffer.from(r.result.data,'base64'));};
 return{send,ev,until,shot,errors,close:async()=>{await send('Browser.close');}};
}
