import { useEffect, useState } from 'react';
import { getPublicTechnologies } from '../../services/technologiesService';
import '../../styles/engineering-ecosystem.css';

const CORE = [
  { name: 'MongoDB', code: 'M', role: 'Base de datos', aliases: ['mongodb', 'mongo'] },
  { name: 'Express', code: 'E', role: 'API y servidor', aliases: ['express', 'expressjs'] },
  { name: 'React', code: 'R', role: 'Interfaz de usuario', aliases: ['react', 'reactjs'] },
  { name: 'Node.js', code: 'N', role: 'Runtime JavaScript', aliases: ['node', 'nodejs'] },
];
const GROUPS = [
  { id: 'frontend', title: 'Frontend Engineering', code: 'UI', detail: 'Interfaces y aplicaciones web' },
  { id: 'backend', title: 'Backend Engineering', code: 'API', detail: 'Servicios, lógica e integraciones' },
  { id: 'database', title: 'Database Engineering', code: 'DB', detail: 'Persistencia y gestión de datos' },
  { id: 'infra', title: 'Infrastructure & DevOps', code: 'OPS', detail: 'Infraestructura y despliegue' },
  { id: 'mobile', title: 'Mobile Development', code: 'APP', detail: 'Aplicaciones móviles' },
  { id: 'ai', title: 'Artificial Intelligence', code: 'AI', detail: 'Modelos e integraciones de IA' },
  { id: 'tools', title: 'Development Tools', code: 'DEV', detail: 'Herramientas de desarrollo' },
  { id: 'other', title: 'Otras tecnologías', code: '+', detail: 'Tecnologías complementarias' },
];
const initialState = { status: 'loading', items: [] };

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
function keyName(value) { return normalize(value).replace(/[^a-z0-9]/g, ''); }
function coreMatch(item, core) {
  return [item.name, item.slug].some(value => core.aliases.includes(keyName(value)));
}
function groupFor(item) {
  const name = normalize(item.name);
  const category = normalize(item.category || item.type || item.group);
  // Specific tools override broad legacy categories such as "Datos, DB & Cloud".
  if (/react native|react-native|\bexpo\b|flutter|swift|kotlin/.test(name)) return 'mobile';
  if (/gemini|openai|chatgpt|machine learning|\bllm\b|anthropic|langchain/.test(name)) return 'ai';
  if (/vercel|railway|docker|kubernetes|\baws\b|azure|gcp|github actions|linux|nginx|terraform/.test(name)) return 'infra';
  if (/postgres|mongo|mysql|sqlite|supabase|redis|\bsql\b/.test(name)) return 'database';
  if (/mobile|movil/.test(category)) return 'mobile';
  if (/inteligencia artificial|artificial intelligence|machine learning|\b(ai|ia|ml)\b/.test(category)) return 'ai';
  if (/devops|infra|cloud|hosting|deployment/.test(category)) return 'infra';
  if (/front/.test(category)) return 'frontend';
  if (/back/.test(category)) return 'backend';
  if (/database|base de datos|\bdb\b|data|datos|sql/.test(category)) return 'database';
  if (/tool|design|herramient/.test(category)) return 'tools';
  if (/react|javascript|typescript|tailwind|html|css|next|vite|anime/.test(name)) return 'frontend';
  if (/node|express|nestjs|\bapi\b|jwt/.test(name)) return 'backend';
  if (/github|\bgit\b|postman|insomnia|dbeaver|figma|vscode|vs code/.test(name)) return 'tools';
  return 'other';
}
function publicImage(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  if (/^\/(?!\/)/.test(value)) return value;
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; }
}

function TechMark({ name, source, fallback }) {
  const [failedSource, setFailedSource] = useState('');
  const image = publicImage(source);
  return <span className="jd-eco-tech-mark" aria-hidden="true">{image && failedSource !== image ? <img src={image} alt="" width="28" height="28" loading="lazy" decoding="async" onError={() => setFailedSource(image)}/> : <span>{fallback || name.slice(0, 2).toUpperCase()}</span>}</span>;
}

function CoreStack({ items }) {
  return (
    <div className="jd-eco-core">
      <div className="jd-eco-core-head">
        <div><p className="jd-eco-label">STACK PRINCIPAL / FULL STACK</p><h3>MERN Stack<span>.</span></h3><p className="jd-eco-description">MongoDB, Express, React y Node.js como base de mi formación Full Stack.</p></div>
        <a className="jd-secondary jd-eco-credential" href="/#certificaciones">MERN certificado <span aria-hidden="true">↗</span></a>
      </div>
      <ul className="jd-eco-core-grid">
        {CORE.map(core => {
          const registered = items.find(item => coreMatch(item, core));
          return <li key={core.name}><TechMark name={core.name} source={registered?.icon_url} fallback={core.code}/><strong>{core.name}</strong><small>{core.role}</small></li>;
        })}
      </ul>
    </div>
  );
}

function TechnologyGroup({ group, items }) {
  return (
    <article className="jd-eco-group">
      <div className="jd-eco-group-head"><span className="jd-eco-group-code" aria-hidden="true">{group.code}</span><span className="jd-eco-label">{String(items.length).padStart(2, '0')}</span></div>
      <h3>{group.title}</h3><p>{group.detail}</p>
      <ul className="jd-eco-tech-list">{items.map(item => <li key={item.id || item.name}><TechMark name={item.name} source={item.icon_url}/><span>{item.name}</span></li>)}</ul>
    </article>
  );
}

export default function TechnologiesSection() {
  const [state, setState] = useState(initialState);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    getPublicTechnologies().then(data => {
      const list = data?.technologies || data?.data || data;
      if (!Array.isArray(list)) throw new Error('Formato de tecnologías no válido');
      const seen = new Set();
      const items = list.map(item => typeof item === 'string' ? { name: item } : item)
        .filter(item => item && typeof item.name === 'string' && item.name.trim() && item.is_active !== false && item.is_published !== false)
        .map(item => ({ ...item, name: item.name.trim() }))
        .filter(item => { const key = keyName(item.name) || item.name; if (seen.has(key)) return false; seen.add(key); return true; });
      if (active) setState({ status: 'ready', items });
    }).catch(error => {
      if (!active) return;
      console.error('Error cargando tecnologías:', error);
      setState({ status: 'error', items: [] });
    });
    return () => { active = false; };
  }, [attempt]);
  const complementary = state.items.filter(item => !CORE.some(core => coreMatch(item, core)));
  const grouped = GROUPS.map(group => ({ ...group, items: complementary.filter(item => groupFor(item) === group.id) })).filter(group => group.items.length);
  function retry() { setState(initialState); setAttempt(value => value + 1); }

  return (
    <section id="tecnologias" className="jd-eco-section jd-tech-section" aria-labelledby="jd-tech-heading">
      <div className="jd-container">
        <div className="jd-eco-index"><span>04 / TECHNOLOGY ECOSYSTEM</span><span>HERRAMIENTAS Y ESPECIALIDADES</span></div>
        <header className="jd-tech-header">
          <div><p className="jd-eco-label">Tecnologías con propósito</p><h2 className="jd-eco-heading" id="jd-tech-heading">Mi ecosistema <span>tecnológico.</span></h2><p className="jd-eco-description">Herramientas organizadas por su función dentro del desarrollo de aplicaciones y sistemas.</p></div>
          {state.status === 'ready' && <div className="jd-exp-summary"><strong>{String(state.items.length).padStart(2, '0')}</strong><span>Tecnologías registradas</span></div>}
        </header>
        <CoreStack items={state.items}/>
        <div className="jd-eco-complement" aria-busy={state.status === 'loading'}>
          <div className="jd-eco-complement-head"><h3>Stack complementario</h3>{state.status === 'ready' && <span className="jd-eco-label">{grouped.length} {grouped.length === 1 ? 'especialidad' : 'especialidades'}</span>}</div>
          {state.status === 'loading' && <div className="jd-eco-skeleton jd-eco-skeleton-grid" role="status"><span className="sr-only">Cargando tecnologías</span>{[1,2,3].map(n => <div key={n} aria-hidden="true"><i/><i/><i/></div>)}</div>}
          {state.status === 'error' && <div role="alert" className="jd-eco-state"><p>No fue posible cargar las tecnologías registradas.</p><button type="button" className="jd-secondary" onClick={retry}>Reintentar</button></div>}
          {state.status === 'ready' && (grouped.length ? <div className="jd-eco-group-grid">{grouped.map(group => <TechnologyGroup key={group.id} group={group} items={group.items}/>)}</div> : <p className="jd-eco-state">No hay tecnologías complementarias publicadas todavía.</p>)}
        </div>
      </div>
    </section>
  );
}
