import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/public/Navbar';
import Footer from '../../../components/public/Footer';
import Seo from '../../../components/common/Seo';
import RequestBuilder from '../../../components/lab/RequestBuilder';
import ResponseViewer from '../../../components/lab/ResponseViewer';
import RequestHistory from '../../../components/lab/RequestHistory';
import useToast from '../../../hooks/useToast';
import { operations, exampleBody, endpointFor, labRequest, codeExamples } from '../../../services/labService';
import '../../../styles/engineering-lab.css';
export default function ApiPlaygroundPage() {
  const { notify } = useToast();
  const [selected, setSelected] = useState('list');
  const [id, setId] = useState('1');
  const [body, setBody] = useState(exampleBody);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [codeTab, setCodeTab] = useState('curl');
  const session = useRef(null);
  const active = useRef(null);
  const sequence = useRef(0);
  useEffect(() => () => { active.current?.abort(); }, []);
  const operation = operations.find(item => item.value === selected);
  let examples = null;
  try { examples = codeExamples(operation, endpointFor(operation, id), body); } catch { /* invalid ID */ }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); notify({ type: 'success', title: 'Copiado al portapapeles', scope: 'lab' }); }
    catch { notify({ type: 'warning', title: 'No se pudo copiar', message: 'Selecciona el texto manualmente.', scope: 'lab' }); }
  }
  function record(response) {
    const item = { ...response, key: ++sequence.current };
    setResult(item); setHistory(previous => [item, ...previous].slice(0, 15));
  }
  async function execute(reset = false) {
    if (active.current) return;
    let path;
    try { path = reset ? '/reset' : endpointFor(operation, id); }
    catch (err) { setError(err.message); return; }
    // Malformed JSON is deliberately sent to demonstrate real HTTP 400 responses.
    const controller = new AbortController(); active.current = controller; setBusy(true); setError(''); setResult(null);
    try {
      if (!session.current || Date.parse(session.current.expiresAt) <= Date.now()) {
        const created = await labRequest({ method: 'POST', path: '/sessions', signal: controller.signal });
        if (controller.signal.aborted) return;
        if (created.status !== 201 || typeof created.data?.data?.token !== 'string') { record(created); throw new Error('No se pudo iniciar el sandbox. Revisa la respuesta HTTP.'); }
        session.current = created.data.data; setExpiresAt(session.current.expiresAt);
      }
      const response = await labRequest({ method: reset ? 'POST' : operation.method, path, token: session.current.token, body: !reset && operation.body ? body : undefined, signal: controller.signal });
      if (controller.signal.aborted) return;
      record(response);
      if (response.status === 401) { session.current = null; setExpiresAt(null); setError('Sesión vencida. Ejecuta otra petición para iniciar una nueva.'); }
      if (reset && response.status === 200) notify({ type: 'success', title: 'Datos de demostración restablecidos', scope: 'lab' });
      else if (response.status === 429) notify({ type: 'warning', title: 'Límite de peticiones', message: 'Espera el tiempo indicado por el servidor.', scope: 'lab' });
    } catch (err) {
      if (!controller.signal.aborted) { setError(err.name === 'AbortError' ? 'Tiempo de espera agotado (12 s).' : err.message === 'Failed to fetch' ? 'No se pudo conectar con la API. Verifica el backend y CORS.' : err.message); notify({ type: 'error', title: 'Petición no completada', scope: 'lab' }); }
    } finally { if (active.current === controller) { active.current = null; if (!controller.signal.aborted) setBusy(false); } }
  }
  return <><Seo title="REST API Playground" description="Ejecuta peticiones REST reales en un sandbox con datos ficticios." canonicalPath="/lab/api"/><Navbar/>
    <main id="main-content" className="jd-lab-main"><div className="jd-container">
      <nav className="jd-lab-breadcrumb" aria-label="Ruta de navegación"><Link to="/">Inicio</Link><span>/</span><Link to="/lab">Engineering Lab</Link><span>/</span><span aria-current="page">API Playground</span></nav>
      <header className="jd-lab-api-head"><p className="jd-lab-meta jd-lab-accent">01 / REST API PLAYGROUND</p><h1>Prueba la API.<br/><span>Observa la respuesta.</span></h1><p>Operaciones CRUD reales con Express y datos temporales por sesión. Prueba crear, actualizar, eliminar o consultar tareas.</p></header>
      {error && <p className="jd-lab-error" role="alert">{error}</p>}
      <div className="jd-lab-workbench"><RequestBuilder operation={operation} setOperation={setSelected} id={id} setId={setId} body={body} setBody={setBody} busy={busy} onSend={event => { event.preventDefault(); void execute(); }} onReset={() => void execute(true)} expiresAt={expiresAt}/><ResponseViewer result={result} onCopy={copy} busy={busy}/></div>
      <div className="jd-lab-workbench jd-lab-secondary-grid"><RequestHistory history={history} onSelect={setResult} onClear={() => setHistory([])}/><section className="jd-lab-panel"><div className="jd-lab-panel-head"><h2>Ejemplo de código</h2><button type="button" className="jd-secondary jd-lab-mini" disabled={!examples} onClick={() => copy(examples[codeTab])}>Copiar</button></div><div className="jd-lab-tabs">{['curl', 'fetch'].map(tab => <button type="button" key={tab} aria-pressed={codeTab === tab} onClick={() => setCodeTab(tab)}>{tab === 'curl' ? 'cURL' : 'Fetch'}</button>)}</div><pre className="jd-lab-output jd-lab-code" tabIndex={0}>{examples?.[codeTab] || 'Ingresa un ID válido.'}</pre><p className="jd-lab-muted jd-lab-small">Los ejemplos crean o utilizan su propia sesión de demostración; no incluyen JWT ni secretos.</p></section></div>
      <aside className="jd-lab-notice"><strong>Entorno temporal</strong><p>Las tareas se guardan en memoria del servidor durante un máximo de 15 minutos. No persisten al recargar la página, reiniciar el backend o vencer la sesión. No hay acceso a datos reales.</p></aside>
    </div></main><Footer/></>;
}
