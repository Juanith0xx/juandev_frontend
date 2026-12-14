import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/public/Navbar';
import Footer from '../../../components/public/Footer';
import Seo from '../../../components/common/Seo';
import SqlEditor from '../../../components/lab/SqlEditor';
import SqlSchema from '../../../components/lab/SqlSchema';
import useToast from '../../../hooks/useToast';
import { examples } from '../../../services/sqlLabData';
import { cellText, toCsv, downloadText } from '../../../services/sqlLabExport';
import '../../../styles/engineering-lab.css';
import '../../../styles/sql-playground.css';

const INIT_TIMEOUT = 90000;
const QUERY_TIMEOUT = 12000;

export default function SqlPlaygroundPage() {
  const { notify } = useToast();
  const [sql, setSql] = useState(examples[0].sql);
  const [example, setExample] = useState('0');
  const [status, setStatus] = useState('loading');
  const [version, setVersion] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const workerRef = useRef(null);
  const pending = useRef(null);
  const seq = useRef(0);
  const dispose = useCallback(() => {
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = null;
    workerRef.current?.terminate(); workerRef.current = null;
  }, []);
  const start = useCallback(() => {
    dispose();
    let worker;
    try { worker = new Worker(new URL('../../../workers/sqlLab.worker.js', import.meta.url), { type:'module' }); }
    catch (err) { setStatus('failed'); setError(`No se pudo iniciar el motor: ${err.message}`); return; }
    workerRef.current = worker;
    function fail(message) {
      if (workerRef.current !== worker) return;
      dispose(); setStatus('failed'); setError(message);
    }
    worker.onerror = event => { event.preventDefault(); fail('No se pudo cargar o ejecutar PostgreSQL. Revisa la consola y vuelve a iniciar el motor.'); };
    worker.onmessageerror = () => fail('No se pudo leer la respuesta del motor. Reinicia el entorno.');
    worker.onmessage = ({data}) => {
      const request = pending.current;
      if (workerRef.current !== worker || !request || request.id !== data.id) return;
      clearTimeout(request.timer); pending.current = null;
      if (request.kind === 'init') {
        if (!data.ok) { fail(`Error al inicializar PostgreSQL: ${data.error}`); return; }
        setVersion(data.result.version); setStatus('ready'); setError(''); return;
      }
      setStatus('ready');
      if (!data.ok) {
        const message = `${data.code ? `[${data.code}] ` : ''}${data.error}`;
        setError(message); setResult(null);
        setHistory(old => [{id:request.id, sql:request.sql, error:message}, ...old].slice(0,15));
      } else {
        setError(''); setResult(data.result);
        setHistory(old => [{id:request.id, sql:request.sql, result:data.result}, ...old].slice(0,15));
      }
    };
    const id = ++seq.current;
    pending.current = {id, kind:'init', timer:setTimeout(() => fail('La carga del motor superó 90 segundos. Revisa tu conexión y vuelve a intentar.'), INIT_TIMEOUT)};
    worker.postMessage({id,kind:'init'});
  }, [dispose]);
  useEffect(() => { const timer = setTimeout(start, 0); return () => { clearTimeout(timer); dispose(); }; }, [start,dispose]);

  function loadQuery(query) { setSql(query); setExample(''); }
  function chooseExample(value) { setExample(value); if (value !== '') setSql(examples[Number(value)].sql); }
  function reset() {
    setStatus('loading'); setVersion(''); setError(''); setResult(null); setHistory([]); setSql(examples[0].sql); setExample('0'); start();
  }
  function stop() {
    dispose(); setStatus('failed'); setVersion(''); setResult(null); setError('Consulta detenida. Se descartó la base temporal. Restablece los datos para continuar.');
  }
  function run() {
    if (!workerRef.current || pending.current || status !== 'ready') return;
    const query = sql.trim();
    if (!query) { setError('Escribe una consulta SQL.'); return; }
    const id = ++seq.current;
    setStatus('running'); setError(''); setResult(null);
    pending.current = {id,kind:'query',sql:query,timer:setTimeout(() => {
      dispose(); setStatus('failed'); setVersion(''); setError('La consulta superó 12 segundos. El motor se detuvo y la base temporal se descartó. Restablece los datos.');
    }, QUERY_TIMEOUT)};
    workerRef.current.postMessage({id,kind:'query',sql:query});
  }
  async function copy() {
    if (!result) return;
    try { await navigator.clipboard.writeText(JSON.stringify({columns:result.columns.map(c=>c.name),rows:result.rows}, null,2)); notify({type:'success',title:'Resultado copiado',scope:'lab'}); }
    catch { notify({type:'warning',title:'No se pudo copiar',message:'Puedes exportar el resultado como JSON.',scope:'lab'}); }
  }
  function exportResult(format) {
    if (!result) return;
    if (format === 'csv') downloadText('\uFEFF'+toCsv(result),'juandev-sql.csv','text/csv;charset=utf-8');
    else downloadText(JSON.stringify({columns:result.columns.map(c=>c.name),rows:result.rows,total:result.total,truncated:result.truncated},null,2),'juandev-sql.json','application/json');
  }
  function restoreHistory(item) { setSql(item.sql); setExample(''); setError(item.error || ''); setResult(item.result || null); }
  const busy = status === 'running' || status === 'loading';
  return <><Seo title="SQL Playground" description="Ejecuta consultas PostgreSQL reales en un entorno de demostración dentro del navegador." canonicalPath="/lab/sql"/><Navbar/>
    <main id="main-content" className="jd-lab-main jd-sql-main"><div className="jd-container">
      <nav className="jd-lab-breadcrumb" aria-label="Ruta de navegación"><Link to="/">Inicio</Link><span>/</span><Link to="/lab">Engineering Lab</Link><span>/</span><span aria-current="page">SQL Playground</span></nav>
      <header className="jd-lab-api-head"><p className="jd-lab-meta jd-lab-accent">02 / DATABASE ENGINEERING</p><h1>Escribe SQL.<br/><span>Explora los datos.</span></h1><p>Ejecuta consultas reales con PostgreSQL, explora relaciones y analiza planes de ejecución. Todo en tu navegador, sin conexión a la base de datos de producción.</p></header>
      <div className="jd-sql-status" role="status"><span className={`jd-sql-dot ${status}`} aria-hidden="true"/><strong>{status==='ready'?'Motor disponible':status==='loading'?'Cargando PostgreSQL…':status==='running'?'Ejecutando consulta…':'Motor detenido'}</strong><span className="jd-lab-meta">{version ? `POSTGRESQL ${version} / WASM` : 'PGLITE / WEB WORKER'}</span><span className="jd-sql-local">MEMORIA TEMPORAL</span></div>
      {error && <p className="jd-lab-error" role="alert">{error}</p>}
      <div className="jd-sql-workbench"><SqlSchema onSelect={loadQuery}/><section className="jd-lab-panel"><div className="jd-lab-panel-head"><h2>SQL Editor</h2><span className="jd-lab-meta">CTRL / CMD + ENTER</span></div>
        <label className="jd-sql-example-label" htmlFor="sql-example">Ejercicios y consultas de ejemplo</label><select id="sql-example" className="jd-sql-select" value={example} onChange={e=>chooseExample(e.target.value)}><option value="">Consulta personalizada</option>{['Básico','Intermedio','Avanzado'].map(level=><optgroup key={level} label={level}>{examples.map((item,index)=>item.level===level?<option key={item.title} value={index}>{item.title}</option>:null)}</optgroup>)}</select>
        {example!=='' && <p className="jd-lab-small jd-lab-muted jd-sql-example-note">{examples[Number(example)].description}</p>}
        <SqlEditor value={sql} onChange={loadQuery} onRun={run} busy={busy}/>
        <div className="jd-lab-actions jd-sql-actions"><button className="jd-primary" type="button" disabled={status!=='ready'||!sql.trim()} onClick={run}>{status==='running'?'Ejecutando…':'▶ Ejecutar consulta'}</button><button className="jd-secondary" type="button" disabled={busy} onClick={()=>loadQuery('')}>Limpiar editor</button>{busy&&<button className="jd-secondary" type="button" onClick={stop}>Detener motor</button>}<button className="jd-secondary" type="button" disabled={busy} onClick={reset}>Restablecer datos</button></div>
        <p className="jd-lab-small jd-lab-muted">Una sentencia por ejecución. Los cambios SQL solo afectan esta base temporal; no ingreses información personal.</p>
      </section></div>
      <section className="jd-lab-panel jd-sql-results"><div className="jd-lab-panel-head"><h2>Query Results</h2><div className="jd-sql-export"><button className="jd-secondary jd-lab-mini" type="button" disabled={!result||busy} onClick={copy}>Copiar JSON</button><button className="jd-secondary jd-lab-mini" type="button" disabled={!result?.columns.length||busy} onClick={()=>exportResult('csv')}>CSV ↓</button><button className="jd-secondary jd-lab-mini" type="button" disabled={!result||busy} onClick={()=>exportResult('json')}>JSON ↓</button></div></div>
        {result ? <><div className="jd-lab-response-metrics" role="status"><span className="jd-lab-good">Consulta ejecutada</span><span>{result.elapsed.toFixed(2)} ms</span><span>{result.total} filas devueltas</span>{!result.columns.length&&result.affectedRows!==null&&<span>{result.affectedRows} filas afectadas</span>}</div>{result.truncated&&<p className="jd-lab-small jd-lab-muted">Vista limitada a {result.rows.length} filas y {result.columns.length} columnas; algunos valores pueden estar recortados. La exportación contiene solo esta vista.</p>}
          {result.columns.length ? <div className="jd-sql-table-wrap" tabIndex={0} role="region" aria-label="Resultados SQL, desplazamiento horizontal"><table><thead><tr><th scope="col">#</th>{result.columns.map((col,i)=><th scope="col" key={i}>{col.name}</th>)}</tr></thead><tbody>{result.rows.map((row,i)=><tr key={i}><th scope="row">{i+1}</th>{row.map((value,j)=><td key={j} className={value===null?'jd-sql-null':undefined}>{cellText(value)}</td>)}</tr>)}</tbody></table>{!result.rows.length&&<p className="jd-sql-empty">La consulta no devolvió filas.</p>}</div> : <p className="jd-sql-empty">Sentencia completada sin conjunto de resultados.</p>}</> : <p className="jd-sql-empty">{status==='running'?'PostgreSQL está ejecutando la consulta…':'Ejecuta una consulta para visualizar los resultados.'}</p>}
        <p className="jd-lab-small jd-lab-muted">Tiempo medido en el Worker; incluye la ejecución y lectura de resultados del motor. No es latencia de red.</p>
      </section>
      <section className="jd-lab-panel jd-sql-results"><div className="jd-lab-panel-head"><h2>Historial de consultas</h2><button className="jd-secondary jd-lab-mini" type="button" disabled={!history.length||busy} onClick={()=>setHistory([])}>Limpiar historial</button></div>{history.length?<ol className="jd-lab-history">{history.map(item=><li key={item.id}><button type="button" disabled={busy} onClick={()=>restoreHistory(item)}><code>{item.sql.replace(/\s+/g,' ').slice(0,130)}</code><span className={item.error?'jd-lab-bad':'jd-lab-good'}>{item.error?'Error SQL':`${item.result.elapsed.toFixed(2)} ms`}</span></button></li>)}</ol>:<p className="jd-lab-small jd-lab-muted">Sin consultas ejecutadas. Se conservan hasta 15 por visita.</p>}</section>
      <aside className="jd-lab-notice"><strong>Sandbox de base de datos local</strong><p>El esquema es ficticio y se crea en memoria mediante WebAssembly. No utiliza la API, JWT, Railway ni PostgreSQL de producción. Salir de esta página, restablecer o detener el motor descarta los datos. Límite de visualización: 200 filas, 60 columnas y 4.000 caracteres por celda (con tope total de respuesta). Las consultas muy grandes pueden consumir recursos antes de aplicar ese límite.</p><p><Link to="/lab/api" className="jd-secondary">Explorar API Playground →</Link></p></aside>
    </div></main><Footer/></>;
}
