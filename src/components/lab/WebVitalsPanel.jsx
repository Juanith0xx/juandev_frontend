import { useEffect, useState } from 'react';
import { maxLayoutShift, observedInteractionLatency, ms } from '../../services/performanceLab';
import PerformanceMetrics from './PerformanceMetrics';
export default function WebVitalsPanel() {
  const [metrics,setMetrics]=useState({fcp:null,lcp:null,cls:null,inp:null,count:0});
  useEffect(()=>{
    const supported=globalThis.PerformanceObserver?.supportedEntryTypes||[];
    const observers=[], shifts=[], events=[];let lcp=null;let cls=null;let inp=null;
    function publish(){setMetrics({fcp:performance.getEntriesByName('first-contentful-paint','paint')[0]?.startTime??null,lcp,cls,inp:inp?.value??null,count:inp?.count??0});}
    function observe(type,callback,options={}){if(!supported.includes(type))return;try{const observer=new PerformanceObserver(list=>{callback(list.getEntries());publish();});observer.observe({type,buffered:true,...options});observers.push(observer);}catch{/* API unavailable in this browser */}}
    observe('paint',()=>{});
    observe('largest-contentful-paint',entries=>{lcp=entries.at(-1)?.startTime??lcp;});
    observe('layout-shift',entries=>{shifts.push(...entries.map(e=>({startTime:e.startTime,value:e.value,hadRecentInput:e.hadRecentInput})));cls=maxLayoutShift(shifts);});
    observe('event',entries=>{events.push(...entries.map(e=>({interactionId:e.interactionId,duration:e.duration})));inp=observedInteractionLatency(events);},{durationThreshold:16});
    return ()=>observers.forEach(o=>o.disconnect());
  },[]);
  return <section className="jd-lab-panel jd-perf-panel" aria-labelledby="perf-vitals"><div className="jd-lab-panel-head"><h2 id="perf-vitals">Web Vitals / observación local</h2><span className="jd-lab-meta">PERFORMANCE OBSERVER</span></div><PerformanceMetrics items={[{label:'FCP',value:ms(metrics.fcp),detail:'Primer contenido'},{label:'LCP observado',value:ms(metrics.lcp),detail:'Mayor contenido visible'},{label:'CLS observado',value:metrics.cls===null?'—':metrics.cls.toFixed(3),detail:'Ventana máxima observada'},{label:'INP aproximado',value:ms(metrics.inp),detail:`${metrics.count} interacciones registradas`}]} /><p className="jd-lab-muted jd-lab-small">Mediciones parciales del documento actual, no de esta ruta SPA en particular. Pueden faltar entradas previas al montaje o no estar soportadas. INP es una aproximación de eventos observados (umbral de 16 ms); no equivale a CrUX ni a un informe oficial de PageSpeed. Recarga directamente esta ruta e interactúa para observar nuevas entradas.</p></section>;
}
