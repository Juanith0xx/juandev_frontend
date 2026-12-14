import { labRequest } from './labService';
import { NETWORK_COUNTS, delay, cpuWork, sampleFrames } from './performanceLab.js';
export async function runLatency(count,signal,onSample) {
  if(!NETWORK_COUNTS.includes(count))throw new Error('Cantidad no permitida.');
  const created=await labRequest({method:'POST',path:'/sessions',signal});
  if(created.status!==201||!created.data?.data?.token)throw new Error(`No se pudo iniciar sandbox (HTTP ${created.status}).`);
  const token=created.data.data.token,samples=[];
  for(let i=0;i<count;i++){
    if(signal.aborted)throw new DOMException('Cancelado','AbortError');
    const start=performance.now();const r=await labRequest({method:'GET',path:'/tasks',token,signal});
    if(signal.aborted)throw new DOMException('Cancelado','AbortError');
    const sample={index:i+1,ms:performance.now()-start,status:r.status,bytes:r.bytes};samples.push(sample);onSample([...samples]);
    if(r.status===401||r.status===429||r.status>=500)break;
    if(i<count-1)await delay(180,signal);
  }
  return samples;
}
export function workerJob(kind,size,signal) {
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(new DOMException('Cancelado','AbortError'));return;}
    const start=performance.now();const worker=new Worker(new URL('../workers/performance.worker.js',import.meta.url),{type:'module'});
    const finish=(error,value)=>{clearTimeout(timer);signal.removeEventListener('abort',abort);worker.terminate();error?reject(error):resolve(value);};
    const abort=()=>finish(new DOMException('Cancelado','AbortError'));
    const timer=setTimeout(()=>finish(new Error('Tiempo máximo del Worker agotado (15 s).')),15000);
    signal.addEventListener('abort',abort,{once:true});
    worker.onmessage=({data})=>data.ok?finish(null,{result:data.result,totalMs:performance.now()-start}):finish(new Error(data.error));
    worker.onerror=()=>finish(new Error('No se pudo ejecutar el Worker.'));
    worker.postMessage({kind,size});
  });
}
function nextFrame(signal) {
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(new DOMException('Cancelado','AbortError'));return;}
    const cleanup=()=>{cancelAnimationFrame(id);clearTimeout(timer);signal.removeEventListener('abort',abort);document.removeEventListener('visibilitychange',visibility);};
    const abort=()=>{cleanup();reject(new DOMException('Cancelado','AbortError'));};
    const visibility=()=>{if(document.hidden){cleanup();reject(new Error('Mantén la pestaña visible.'));}};
    const id=requestAnimationFrame(t=>{cleanup();resolve(t);});
    const timer=setTimeout(()=>{cleanup();reject(new Error('No se recibió un frame a tiempo.'));},3000);
    signal.addEventListener('abort',abort,{once:true});document.addEventListener('visibilitychange',visibility);visibility();
  });
}
export async function runFrames(signal,duration=1500) {
  if(document.hidden)throw new Error('Mantén la pestaña visible.');
  const start=await nextFrame(signal),timestamps=[start];
  while(timestamps.at(-1)-start<duration){if(document.hidden)throw new Error('La pestaña dejó de estar visible.');timestamps.push(await nextFrame(signal));}
  return sampleFrames(timestamps);
}
async function measureWithFrames(task,signal){
  const times=[];let id;const tick=t=>{times.push(t);id=requestAnimationFrame(tick);};id=requestAnimationFrame(tick);
  try{await nextFrame(signal);await nextFrame(signal);const result=await task();await nextFrame(signal);await nextFrame(signal);return {...result,maxFrameGap:sampleFrames(times)?.maxGap??null};}finally{cancelAnimationFrame(id);}
}
export async function compareThreads(size,signal){
  if(document.hidden)throw new Error('Mantén la pestaña visible.');
  const main=await measureWithFrames(()=>{const t=performance.now();const checksum=cpuWork(size);const computeMs=performance.now()-t;return {computeMs,totalMs:computeMs,checksum};},signal);
  await delay(150,signal);
  const worker=await measureWithFrames(async()=>{const r=await workerJob('cpu',size,signal);return {...r.result,totalMs:r.totalMs};},signal);
  if(document.hidden)throw new Error('La pestaña dejó de estar visible.');
  if(main.checksum!==worker.checksum)throw new Error('Checksum diferente entre hilos.');
  return {main,worker,size};
}
