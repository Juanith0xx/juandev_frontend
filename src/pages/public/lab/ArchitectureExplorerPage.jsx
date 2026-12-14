import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/public/Navbar';
import Footer from '../../../components/public/Footer';
import Seo from '../../../components/common/Seo';
import ArchitectureDiagram from '../../../components/lab/ArchitectureDiagram';
import { architectures, resolveStep } from '../../../services/architectureLabData.js';
import '../../../styles/engineering-lab.css';
import '../../../styles/architecture-explorer.css';

const initialFlow = { step: -1, playing: false, inspected: null };

function ArchitectureWorkbench({ model }) {
  const [flow, setFlow] = useState(initialFlow);
  const current = resolveStep(model, flow.step);
  const selectedId = flow.inspected || current?.to || model.nodes[0].id;
  const selected = model.nodes.find(node => node.id === selectedId);
  const nameOf = id => model.nodes.find(node => node.id === id)?.title || id;
  const last = model.steps.length - 1;

  useEffect(() => {
    if (!flow.playing) return undefined;
    const timer = window.setTimeout(() => {
      setFlow(previous => {
        if (!previous.playing) return previous;
        const next = Math.min(previous.step + 1, last);
        return { step: next, playing: next < last, inspected: null };
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [flow.playing, flow.step, last]);

  function jump(step) {
    setFlow({ step: Math.max(-1, Math.min(step, last)), playing: false, inspected: null });
  }
  function togglePlay() {
    setFlow(previous => {
      if (previous.playing) return { ...previous, playing: false };
      const step = previous.step < 0 || previous.step >= last ? 0 : previous.step;
      return { step, playing: step < last, inspected: null };
    });
  }
  function inspect(id) {
    setFlow(previous => ({ ...previous, inspected: id, playing: false }));
  }

  return (
    <>
      <section className="jd-lab-panel jd-arch-model" aria-labelledby="jd-arch-model-title">
        <div className="jd-arch-model-head">
          <div><p className="jd-lab-meta jd-lab-accent">{model.category}</p><h2 id="jd-arch-model-title">{model.title}</h2><p className="jd-lab-small jd-lab-muted">{model.context}</p></div>
          <div className="jd-arch-stats"><span><strong>{model.nodes.length}</strong> componentes</span><span><strong>{model.edges.length}</strong> conexiones</span><span><strong>{model.steps.length}</strong> pasos</span></div>
        </div>
        <p className="jd-arch-description">{model.description}</p>
        <div className="jd-arch-active-label"><span className="jd-lab-meta">FLUJO / {flow.step + 1} DE {model.steps.length}</span><strong>{current ? `${nameOf(current.from)} → ${nameOf(current.to)}` : 'Vista general'}</strong><span className="jd-lab-small jd-lab-muted">{current?.title || model.flowTitle}</span></div>
          <div className="jd-arch-controls">
            <button type="button" className="jd-primary" onClick={togglePlay}>{flow.playing ? 'Pausar' : flow.step === last ? 'Reproducir de nuevo' : 'Reproducir flujo'}</button>
            <button type="button" className="jd-secondary" disabled={flow.step < 0} onClick={() => jump(flow.step - 1)}>Anterior</button>
            <button type="button" className="jd-secondary" disabled={flow.step === last} onClick={() => jump(flow.step + 1)}>Siguiente</button>
            <button type="button" className="jd-secondary" onClick={() => jump(-1)}>Reiniciar</button>
          </div>
        <ArchitectureDiagram model={model} current={current} selectedId={selectedId} onSelect={inspect} />
        <div className="jd-arch-legend"><span><i /> Conexión de referencia</span><span><i /> Flujo activo</span><span>Selecciona un componente para inspeccionarlo.</span></div>
      </section>
      <div className="jd-arch-details-grid">
        <section className="jd-lab-panel jd-arch-flow" aria-labelledby="jd-arch-flow-title">
          <div className="jd-lab-panel-head"><h2 id="jd-arch-flow-title">Simulador de flujo</h2><span className="jd-lab-meta">{flow.step + 1} / {model.steps.length}</span></div>
          <p className="jd-lab-meta jd-lab-accent">ESCENARIO / {model.flowTitle}</p>
          <div className="jd-arch-progress" role="progressbar" aria-label="Progreso del flujo" aria-valuemin={0} aria-valuemax={model.steps.length} aria-valuenow={flow.step + 1}><span style={{ width: `${100 * (flow.step + 1) / model.steps.length}%` }} /></div>
          <div className="jd-arch-current" aria-live={flow.playing ? 'off' : 'polite'} aria-atomic="true">
            <strong>{current?.title || 'Vista general'}</strong>
            {current && <p className="jd-arch-route">{nameOf(current.from)} <span aria-hidden="true">→</span> {nameOf(current.to)} <small>{current.connection.protocol}</small></p>}
            <p>{current?.detail || 'Ejecuta la simulación o selecciona un paso para ver cómo se comunican los componentes.'}</p>
          </div>
          <ol className="jd-arch-steps" aria-label="Pasos del flujo">
            {model.steps.map((step, index) => <li key={index}><button type="button" aria-current={flow.step === index ? 'step' : undefined} onClick={() => jump(index)}><span className="jd-lab-meta">{String(index + 1).padStart(2, '0')}</span><span>{step.title}</span><span aria-hidden="true">{flow.step > index ? '✓' : '→'}</span></button></li>)}
          </ol>
        </section>
        <section className="jd-lab-panel jd-arch-inspector" aria-labelledby="jd-arch-inspector-title">
          <div className="jd-lab-panel-head"><h2 id="jd-arch-inspector-title">Component Inspector</h2><span className="jd-lab-meta">{selected.role}</span></div>
          <div className="jd-arch-selected"><span className="jd-lab-meta jd-lab-accent">COMPONENTE</span><h3>{selected.title}</h3><p>{selected.description}</p></div>
          <dl className="jd-arch-properties"><div><dt>Tecnología / función</dt><dd>{selected.stack}</dd></div><div><dt>Control recomendado</dt><dd>{selected.safeguard}</dd></div></dl>
          <h3 className="jd-arch-subheading">Conexiones del componente</h3>
          <ul className="jd-arch-connections">{model.edges.filter(edge => edge.from === selectedId || edge.to === selectedId).map(edge => <li key={edge.id}><button type="button" onClick={() => inspect(edge.from === selectedId ? edge.to : edge.from)}><strong>{nameOf(edge.from)} → {nameOf(edge.to)}</strong><small>{edge.protocol}</small></button></li>)}</ul>
          <aside className="jd-arch-tradeoff"><p className="jd-lab-meta jd-lab-accent">DECISIONES DE DISEÑO</p><h3>Trade-offs</h3><p>{model.tradeoff}</p></aside>
        </section>
      </div>
    </>
  );
}

export default function ArchitectureExplorerPage() {
  const [selectedModel, setSelectedModel] = useState(architectures[0].id);
  const model = architectures.find(item => item.id === selectedModel);
  return (
    <>
      <Seo title="Architecture Explorer" description="Explora modelos de arquitectura de software y simula flujos de comunicación entre sus componentes." canonicalPath="/lab/architecture" />
      <Navbar />
      <main id="main-content" className="jd-lab-main jd-arch-main"><div className="jd-container">
        <nav className="jd-lab-breadcrumb" aria-label="Ruta de navegación"><Link to="/">Inicio</Link><span>/</span><Link to="/lab">Engineering Lab</Link><span>/</span><span aria-current="page">Architecture Explorer</span></nav>
        <header className="jd-lab-api-head"><p className="jd-lab-meta jd-lab-accent">03 / SYSTEM DESIGN</p><h1>Diseña sistemas.<br/><span>Comprende su arquitectura.</span></h1><p>Inspecciona componentes, explora decisiones de diseño y sigue el recorrido de los datos en seis modelos interactivos.</p></header>
        <section className="jd-arch-picker" aria-labelledby="jd-arch-picker-title"><div className="jd-lab-section-head"><h2 id="jd-arch-picker-title">Selecciona una arquitectura</h2><span className="jd-lab-meta">06 / MODELOS</span></div><div className="jd-arch-model-grid">{architectures.map((item, index) => <button type="button" key={item.id} aria-pressed={item.id === selectedModel} onClick={() => setSelectedModel(item.id)}><span className="jd-lab-meta">/{String(index + 1).padStart(2, '0')} · {item.category}</span><strong>{item.title}</strong><span aria-hidden="true" className="jd-arch-picker-arrow">↗</span></button>)}</div></section>
        <ArchitectureWorkbench key={model.id} model={model} />
        <aside className="jd-lab-notice"><strong>Entorno educativo · simulación conceptual</strong><p>Los diagramas ilustran patrones de software; no son inventarios verificados de infraestructura ni describen la topología exacta de proyectos en producción. Los flujos se reproducen localmente, sin peticiones a servicios externos, credenciales ni datos privados.</p></aside>
        <div className="jd-arch-back"><Link className="jd-secondary" to="/lab">← Volver al Engineering Lab</Link></div>
      </div></main><Footer />
    </>
  );
}
