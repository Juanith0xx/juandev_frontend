export const NETWORK_COUNTS = [5, 10, 20];
export const DATA_SIZES = [1000, 5000, 10000];
export const WORK_SIZES = [250000, 1000000, 3000000];
export const LOOKUPS = 1000;
export function summarize(values) {
  const sorted = values.filter(v => Number.isFinite(v) && v >= 0).sort((a,b) => a-b);
  if (!sorted.length) return null;
  return { count: sorted.length, min: sorted[0], max: sorted.at(-1), mean: sorted.reduce((s,v)=>s+v,0)/sorted.length, p95: sorted[Math.ceil(sorted.length*.95)-1] };
}
export function ms(value) { return Number.isFinite(value) ? `${value.toFixed(2)} ms` : '—'; }
export function delay(duration, signal) {
  return new Promise((resolve,reject)=>{
    if (signal?.aborted) { reject(new DOMException('Cancelado','AbortError')); return; }
    const onAbort=()=>{clearTimeout(timer);reject(new DOMException('Cancelado','AbortError'));};
    const timer=setTimeout(()=>{signal?.removeEventListener('abort',onAbort);resolve();},duration);
    signal?.addEventListener('abort',onAbort,{once:true});
  });
}
export function makeDataset(size) {
  if (!DATA_SIZES.includes(size)) throw new Error('Tamaño de datos no permitido.');
  const keys=Array.from({length:size},(_,i)=>`key-${i}`);
  // Same queries for every structure: exactly half hits, half misses.
  const queries=Array.from({length:LOOKUPS},(_,i)=>`key-${(i%2===0 ? 0 : size)+(Math.floor(i/2)*7919%size)}`);
  return { keys,queries };
}
export function benchmarkMembership(size, now=()=>performance.now()) {
  const {keys,queries}=makeDataset(size);
  const cases=[['Array',()=>[...keys],(d,k)=>d.includes(k)],['Set',()=>new Set(keys),(d,k)=>d.has(k)],['Map',()=>new Map(keys.map(k=>[k,true])),(d,k)=>d.has(k)],['Object',()=>Object.assign(Object.create(null),Object.fromEntries(keys.map(k=>[k,true]))),(d,k)=>Object.hasOwn(d,k)]];
  return cases.map(([name,build,has])=>{
    const t=now(), data=build(), setupMs=now()-t;
    let warm=0; for(const key of queries) warm+=Number(has(data,key));
    const samples=[]; let hits=0;
    for(let round=0;round<5;round++) { const start=now();hits=0;for(const key of queries)hits+=Number(has(data,key));samples.push(now()-start); }
    if(hits!==LOOKUPS/2||warm!==hits)throw new Error('Resultado inconsistente del benchmark.');
    return {name,setupMs,medianMs:[...samples].sort((a,b)=>a-b)[2],samples,hits,lookups:LOOKUPS};
  });
}
export function cpuWork(iterations) {
  if (!WORK_SIZES.includes(iterations)) throw new Error('Carga no permitida.');
  let checksum=2166136261;
  for(let i=0;i<iterations;i++) { checksum=Math.imul(checksum^(i+1),16777619); checksum=(checksum^(checksum>>>13))|0; }
  return checksum>>>0;
}
export function sampleFrames(timestamps) {
  const gaps=timestamps.slice(1).map((v,i)=>v-timestamps[i]).filter(v=>v>0);
  const stats=summarize(gaps);
  return stats?{fps:1000/stats.mean,meanGap:stats.mean,maxGap:stats.max,p95Gap:stats.p95,frames:gaps.length}:null;
}
export function maxLayoutShift(entries) {
  let max=0,total=0,start=-Infinity,last=-Infinity;
  for(const e of [...entries].sort((a,b)=>a.startTime-b.startTime)) {
    if(e.hadRecentInput)continue;
    if(e.startTime-last>=1000||e.startTime-start>=5000){start=e.startTime;total=0;}
    total+=e.value;last=e.startTime;max=Math.max(max,total);
  }
  return max;
}
export function observedInteractionLatency(entries) {
  const groups=new Map();
  for(const e of entries)if(e.interactionId)groups.set(e.interactionId,Math.max(groups.get(e.interactionId)||0,e.duration));
  const sorted=[...groups.values()].sort((a,b)=>b-a);
  return sorted.length?{value:sorted[Math.floor(sorted.length/50)],count:sorted.length}:null;
}
// CSV export is restricted to generated benchmark metrics, not arbitrary user content.
export function toCsv(rows) {
  if(!rows.length)return '';
  const keys=[...new Set(rows.flatMap(row=>Object.keys(row)))];
  const cell=value=>{let s=String(value??'');if(/^[=+\-@\t\r\n]/.test(s)&&typeof value!=='number')s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  return [keys.map(cell).join(','),...rows.map(row=>keys.map(k=>cell(row[k])).join(','))].join('\r\n');
}
export function downloadResults(name,text,type) {
  const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
