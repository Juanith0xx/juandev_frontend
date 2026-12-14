import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/public/Navbar';
import Footer from '../../../components/public/Footer';
import Seo from '../../../components/common/Seo';
import useToast from '../../../hooks/useToast';
import PerformanceMetrics from '../../../components/lab/PerformanceMetrics';
import LatencyChart from '../../../components/lab/LatencyChart';
import BenchmarkPanel from '../../../components/lab/BenchmarkPanel';
import WorkerBenchmark from '../../../components/lab/WorkerBenchmark';
import WebVitalsPanel from '../../../components/lab/WebVitalsPanel';
import { NETWORK_COUNTS, summarize, ms, toCsv, downloadResults } from '../../../services/performanceLab';
import { runLatency, workerJob, compareThreads, runFrames } from '../../../services/performanceBrowser';
import '../../../styles/engineering-lab.css';
import '../../../styles/performance-lab.css';

export default function PerformanceLabPage(){
  const {notify}=useToast();
  const [count,setCount]=useState(10),[size,setSize]=useState(5000),[work,setWork]=useState(1000000);
  const [samples,setSamples]=useState([]),[membership,setMembership]=useState(null),[threads,setThreads]=useState(null),[frames,setFrames]=useState(null);
  const [history,setHistory]=useState([]),[busy,setBusy]=useState(''),[error,setError]=useState('');
  const active=useRef(null),sequence=useRef(0);
  useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
  const stats=summarize(samples.filter(s=>s.status>=200&&s.status<300).map(s=>s.ms));
  const failures=samples.filter(s=>s.status<200||s.status>=300).length;
  async function run(kind,task){
    if(active.current)return;
    const controller=new AbortController();active.current=controller;setBusy(kind);setError('');
    try{
      const rows=await task(controller.signal);
      if(controller.signal.aborted)return;
      const entry={id:++sequence.current,date:new Date().toISOString(),kind,rows};
      setHistory(prev=>[entry,...prev].slice(0,15));const partial=kind==='HTTP'&&rows.some(row=>row.status<200||row.status>=300);notify({type:partial?'warning':'success',title:partial?'Medición con respuestas HTTP no exitosas':'Medición registrada',scope:'performance'});
    }catch(err){if(!controller.signal.aborted){setError(err.name==='AbortError'?'Tiempo de espera agotado.':err.message);notify({type:'error',title:'Prueba no completada',scope:'performance'});}}
    finally{if(active.current===controller){active.current=null;setBusy('');}}
  }
  function network(){void run('HTTP',async signal=>{setSamples([]);const data=await runLatency(count,signal,setSamples);return data.map(s=>({sample:s.index,status:s.status,ms:s.ms,bytes:s.bytes,requested:count}));});}
  function js(){void run('JavaScript',async signal=>{setMembership(null);const r=await workerJob('membership',size,signal);if(signal.aborted)return [];setMembership({size,rows:r.result});return r.result.flatMap(row=>row.samples.map((duration,i)=>({structure:row.name,size,round:i+1,ms:duration,setupMs:row.setupMs,medianMs:row.medianMs,hits:row.hits,lookups:row.lookups})));});}
  function threading(){void run('Threads',async signal=>{setThreads(null);const r=await compareThreads(work,signal);if(signal.aborted)return [];setThreads(r);return [{thread:'main',iterations:work,...r.main},{thread:'worker',iterations:work,...r.worker}];});}
  function rendering(){void run('Frames',async signal=>{setFrames(null);const r=await runFrames(signal);if(!r)throw new Error('No hay suficientes frames.');if(signal.aborted)return [];setFrames(r);return [r];});}
  function cancel(){active.current?.abort();}
  function exportHistory(format){const rows=history.flatMap(({date,kind,rows:items})=>items.map(row=>({date,kind,...row})));downloadResults(`juandev-performance.${format}`,format==='json'?JSON.stringify(history,null,2):toCsv(rows),format==='json'?'application/json':'text/csv;charset=utf-8');notify({type:'info',title:'Exportación generada',scope:'performance'});}
  const running=Boolean(busy);
  return <><Seo title="Performance Lab" description="Mide latencia HTTP, JavaScript, Web Workers y rendimiento del navegador con pruebas locales." canonicalPath="/lab/performance"/><Navbar/><main id="main-content" className="jd-lab-main jd-perf-main"><div className="jd-container">
    <nav className="jd-lab-breadcrumb" aria-label="Ruta de navegación"><Link to="/">Inicio</Link><span>/</span><Link to="/lab">Engineering Lab</Link><span>/</span><span aria-current="page">Performance Lab</span></nav>
    <header className="jd-lab-api-head"><p className="jd-lab-meta jd-lab-accent">05 / PERFORMANCE ENGINEERING</p><h1>Mide el rendimiento.<br/><span>Optimiza la ejecución.</span></h1><p>Mediciones reales de red, estructuras de datos, hilos de ejecución y fluidez del navegador. Los resultados dependen de tu dispositivo y de la conexión.</p></header>
    <div className="jd-perf-status"><span className="jd-perf-dot"/><strong>{busy?`Ejecutando: ${busy}`:'Listo para medir'}</strong><span className="jd-lab-meta">MEDICIONES REALES / BAJO DEMANDA</span>{busy&&<button type="button" className="jd-secondary jd-lab-mini" onClick={cancel}>Cancelar</button>}</div>
    {error&&<p className="jd-lab-error" role="alert">{error}</p>}
    <section className="jd-lab-panel jd-perf-panel" aria-labelledby="perf-network"><div className="jd-lab-panel-head"><h2 id="perf-network">API Latency</h2><span className="jd-lab-meta">NETWORK / GET</span></div><p className="jd-perf-description">Peticiones secuenciales al endpoint fijo GET /api/lab/tasks, utilizando una sesión temporal. Sin JWT, sin cookies y sin consultas a la base real.</p>
      <div className="jd-perf-controls"><label>Muestras<select value={count} disabled={running} onChange={e=>setCount(Number(e.target.value))}>{NETWORK_COUNTS.map(n=><option key={n}>{n}</option>)}</select></label><button type="button" className="jd-primary" disabled={running} onClick={network}>Medir latencia →</button></div>
      <PerformanceMetrics items={[{label:'Promedio',value:ms(stats?.mean)},{label:'Mínimo',value:ms(stats?.min)},{label:'Máximo',value:ms(stats?.max)},{label:'P95',value:ms(stats?.p95)}]}/>
      <p className="jd-lab-meta">{stats?.count??0} RESPUESTAS 2XX / {failures} NO 2XX</p><LatencyChart samples={samples}/><p className="jd-lab-muted jd-lab-small">Tiempo del navegador incluyendo red, posible preflight, lectura y procesamiento de respuesta. No incluye creación de sesión. Las estadísticas excluyen respuestas no 2xx; P95 por rango más cercano. Muestras pequeñas no representan tráfico de producción.</p>
    </section>
    <div className="jd-perf-grid"><BenchmarkPanel size={size} onSize={setSize} onRun={js} busy={running} result={membership}/><WorkerBenchmark size={work} onSize={setWork} onRun={threading} busy={running} result={threads}/></div>
    <div className="jd-perf-grid"><section className="jd-lab-panel jd-perf-panel" aria-labelledby="perf-render"><div className="jd-lab-panel-head"><h2 id="perf-render">Rendering Lab</h2><span className="jd-lab-meta">REQUEST ANIMATION FRAME</span></div><p className="jd-perf-description">Observa los intervalos entre callbacks de animación durante aproximadamente 1,5 segundos con la pestaña visible.</p><button type="button" className="jd-primary" onClick={rendering} disabled={running}>Medir frames →</button><PerformanceMetrics items={[{label:'FPS estimados',value:frames?frames.fps.toFixed(1):'—'},{label:'Intervalo medio',value:ms(frames?.meanGap)},{label:'P95 intervalo',value:ms(frames?.p95Gap)},{label:'Gap máximo',value:ms(frames?.maxGap)}]}/><p className="jd-lab-muted jd-lab-small">Estimación de frecuencia de callbacks, no medición directa del compositor ni de la pantalla. Las pestañas en segundo plano se excluyen.</p></section><WebVitalsPanel/></div>
    <section className="jd-lab-panel jd-perf-panel" aria-labelledby="perf-history"><div className="jd-lab-panel-head"><h2 id="perf-history">Performance History</h2><span className="jd-lab-meta">{history.length} / 15 PRUEBAS</span></div><div className="jd-perf-export"><button className="jd-secondary jd-lab-mini" disabled={!history.length||running} onClick={()=>exportHistory('json')}>Exportar JSON</button><button className="jd-secondary jd-lab-mini" disabled={!history.length||running} onClick={()=>exportHistory('csv')}>Exportar CSV</button><button className="jd-secondary jd-lab-mini" disabled={!history.length||running} onClick={()=>setHistory([])}>Limpiar historial</button></div>
      {history.length?<div className="jd-perf-history">{history.map(entry=><details key={entry.id}><summary><strong>{entry.kind}</strong><span>{new Date(entry.date).toLocaleTimeString('es-CL')}</span><small>{entry.rows.length} muestras</small></summary><pre className="jd-lab-output jd-lab-code">{JSON.stringify(entry.rows,null,2)}</pre></details>)}</div>:<p className="jd-perf-empty">Las pruebas completadas aparecerán aquí. Los resultados permanecen solo en memoria.</p>}
    </section><aside className="jd-lab-notice"><strong>Metodología</strong><p>Ejecuta una prueba a la vez, repite varias veces y compara bajo condiciones similares. Los benchmarks no sustituyen una auditoría Lighthouse, pruebas de carga ni datos de usuarios reales. El laboratorio no ejecuta peticiones a destinos arbitrarios ni envía resultados al servidor.</p></aside>
  </div></main><Footer/></>;
}
