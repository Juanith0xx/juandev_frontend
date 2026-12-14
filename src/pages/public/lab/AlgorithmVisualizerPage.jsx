import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/public/Navbar';
import Footer from '../../../components/public/Footer';
import Seo from '../../../components/common/Seo';
import AlgorithmChart from '../../../components/lab/AlgorithmChart';
import AlgorithmControls from '../../../components/lab/AlgorithmControls';
import AlgorithmMetrics from '../../../components/lab/AlgorithmMetrics';
import AlgorithmCode from '../../../components/lab/AlgorithmCode';
import useToast from '../../../hooks/useToast';
import { algorithms, initialValues, parseValues, buildTrace, compareAlgorithms, MAX_VALUES } from '../../../services/algorithmLab.js';
import '../../../styles/engineering-lab.css';
import '../../../styles/algorithm-visualizer.css';

export default function AlgorithmVisualizerPage() {
  const { notify } = useToast();
  const [id, setId] = useState('bubble');
  const [values, setValues] = useState(initialValues);
  const [draft, setDraft] = useState(initialValues.join(', '));
  const [target, setTarget] = useState(42);
  const [targetDraft, setTargetDraft] = useState('42');
  const [error, setError] = useState('');
  const [speed, setSpeed] = useState(400);
  const [flow, setFlow] = useState({ step: 0, playing: false });
  const algorithm = algorithms.find(item => item.id === id);
  const trace = useMemo(() => buildTrace(id, values, target), [id, values, target]);
  const comparison = useMemo(() => compareAlgorithms(id, values, target), [id, values, target]);
  const last = trace.length - 1;
  const step = Math.min(flow.step, last);
  const frame = trace[step];
  useEffect(() => {
    if (!flow.playing) return undefined;
    const timer = window.setTimeout(() => {
      setFlow(previous => {
        if (!previous.playing) return previous;
        const next = Math.min(previous.step + 1, last);
        return { step: next, playing: next < last };
      });
    }, speed);
    return () => window.clearTimeout(timer);
  }, [flow.playing, flow.step, last, speed]);

  function jump(next) { setFlow({ step: Math.max(0, Math.min(next, last)), playing: false }); }
  function play() {
    setFlow(previous => previous.playing ? { ...previous, playing: false } : { step: previous.step >= last ? 0 : previous.step, playing: true });
  }
  function changeAlgorithm(next) { setId(next); setFlow({ step: 0, playing: false }); setError(''); }
  function apply(event) {
    event.preventDefault();
    try {
      const parsed = parseValues(draft);
      const nextTarget = algorithm.kind === 'search' ? Number(targetDraft) : target;
      if (!Number.isInteger(nextTarget) || nextTarget < 1 || nextTarget > 100) throw new Error('El valor buscado debe ser un entero del 1 al 100.');
      setValues(parsed); setTarget(nextTarget); setDraft(parsed.join(', ')); setError(''); setFlow({ step: 0, playing: false });
    } catch (err) { setError(err.message); setFlow(previous => ({ ...previous, playing: false })); }
  }
  function replaceValues(next) { setValues(next); setDraft(next.join(', ')); setError(''); setFlow({ step: 0, playing: false }); }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); notify({ type: 'success', title: 'Código copiado', scope: 'lab' }); }
    catch { notify({ type: 'warning', title: 'No se pudo copiar', message: 'Selecciona el código manualmente.', scope: 'lab' }); }
  }
  return <><Seo title="Algorithm Visualizer" description="Visualiza siete algoritmos JavaScript de ordenamiento y búsqueda con métricas y complejidad Big O." canonicalPath="/lab/algorithms"/><Navbar/>
    <main id="main-content" className="jd-lab-main jd-algo-main"><div className="jd-container">
      <nav className="jd-lab-breadcrumb" aria-label="Ruta de navegación"><Link to="/">Inicio</Link><span>/</span><Link to="/lab">Engineering Lab</Link><span>/</span><span aria-current="page">Algorithm Visualizer</span></nav>
      <header className="jd-lab-api-head"><p className="jd-lab-meta jd-lab-accent">04 / ALGORITHMS &amp; DATA STRUCTURES</p><h1>Piensa en algoritmos.<br/><span>Visualiza la lógica.</span></h1><p>Ejecuta algoritmos reales de JavaScript, observa cada comparación y analiza cómo cambia el costo de procesar los datos.</p></header>
      <div className="jd-algo-picker" role="group" aria-label="Seleccionar algoritmo">{algorithms.map(item => <button key={item.id} type="button" aria-pressed={id === item.id} onClick={() => changeAlgorithm(item.id)}><span className="jd-lab-meta">{item.kind === 'sort' ? 'SORT' : 'SEARCH'}</span><strong>{item.name}</strong></button>)}</div>
      <section className="jd-lab-panel jd-algo-input"><div className="jd-lab-panel-head"><h2>Dataset / entrada</h2><span className="jd-lab-meta">{values.length} ELEMENTOS · LOCAL</span></div>
        <form onSubmit={apply} className="jd-algo-form"><div className="jd-algo-field"><label htmlFor="algo-values">Valores (2–{MAX_VALUES}, enteros 1–100)</label><input id="algo-values" value={draft} maxLength={200} onChange={event => setDraft(event.target.value)} autoComplete="off" spellCheck={false}/></div>{algorithm.kind === 'search' && <div className="jd-algo-field jd-algo-target"><label htmlFor="algo-target">Buscar valor</label><input id="algo-target" type="number" min="1" max="100" step="1" required value={targetDraft} onChange={event => setTargetDraft(event.target.value)}/></div>}<button className="jd-primary" type="submit">Aplicar datos</button></form>
        <div className="jd-algo-presets"><button className="jd-secondary jd-lab-mini" type="button" onClick={() => replaceValues(Array.from({length: values.length}, () => Math.floor(Math.random() * 100) + 1))}>Aleatorios</button><button className="jd-secondary jd-lab-mini" type="button" onClick={() => replaceValues([...values].sort((a,b) => a-b))}>Ordenados</button><button className="jd-secondary jd-lab-mini" type="button" onClick={() => replaceValues([...values].sort((a,b) => b-a))}>Invertidos</button><button className="jd-secondary jd-lab-mini" type="button" onClick={() => replaceValues([...initialValues])}>Datos iniciales</button></div>
        <p className="jd-lab-small jd-lab-muted">Pulsa Aplicar datos para utilizar los cambios del editor.{id === 'binary' ? ` Búsqueda binaria: copia ordenada previamente; objetivo aplicado: ${target}.` : algorithm.kind === 'search' ? ` Objetivo aplicado: ${target}.` : ''}</p>{error && <p className="jd-lab-error" role="alert">{error}</p>}
      </section>
      <section className="jd-lab-panel jd-algo-workbench"><div className="jd-lab-panel-head"><h2>{algorithm.name}</h2><span className="jd-lab-meta">{algorithm.kind === 'sort' ? 'SORTING' : 'SEARCH'}</span></div><p className="jd-lab-small jd-lab-muted">{algorithm.description}</p><AlgorithmMetrics frame={frame} algorithm={algorithm}/><AlgorithmChart frame={frame} kind={algorithm.kind}/><AlgorithmControls step={step} last={last} playing={flow.playing} speed={speed} onSpeed={setSpeed} onJump={jump} onPlay={play}/></section>
      <div className="jd-algo-details"><AlgorithmCode algorithm={algorithm} onCopy={copy}/><section className="jd-lab-panel"><div className="jd-lab-panel-head"><h2>Comparación de algoritmos</h2><span className="jd-lab-meta">RESULTADOS FINALES</span></div><p className="jd-lab-small jd-lab-muted">Mismos datos de entrada. Comparación de operaciones, no de tiempos de CPU. {algorithm.kind === 'search' ? 'La búsqueda binaria usa una copia ordenada y excluye ese costo; el índice corresponde al arreglo utilizado.' : 'Las escrituras cuentan asignaciones al arreglo principal (dos por intercambio), no a arreglos auxiliares.'}</p><div className="jd-algo-table-scroll" tabIndex={0}><table className="jd-algo-table"><thead><tr><th>Algoritmo</th><th>Comp.</th><th>Interc.</th><th>Escr.</th>{algorithm.kind === 'search' && <th>Índice</th>}</tr></thead><tbody>{comparison.map(item => <tr key={item.id} className={item.id === id ? 'is-current' : undefined}><th scope="row">{item.name}</th><td>{item.comparisons}</td><td>{item.swaps}</td><td>{item.writes}</td>{algorithm.kind === 'search' && <td>{item.found === -1 ? 'No encontrado' : item.found}</td>}</tr>)}</tbody></table></div><p className="jd-lab-small jd-lab-muted">Una comparación de claves se cuenta como una operación. El costo de generar y almacenar la animación no forma parte de Big O.</p></section></div>
      <aside className="jd-lab-notice"><strong>Laboratorio local</strong><p>Los datos se procesan en memoria del navegador. No se ejecuta código introducido por el visitante ni se consulta el backend. El límite de 32 valores mantiene acotado el número de pasos.</p></aside>
    </div></main><Footer/></>;
}
