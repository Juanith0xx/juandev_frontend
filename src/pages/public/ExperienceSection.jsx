import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getPublicExperiences } from '../../services/experiencesService';
import '../../styles/engineering-ecosystem.css';

const initialState = { status: 'loading', items: [] };
const formatter = new Intl.DateTimeFormat('es-CL', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : formatter.format(date);
}

function isFeatured(item) {
  return item.is_current === true && item.id === 'd7f6d60f-38d6-4aa6-8bd9-3420ccf19727'
    && !item.is_confidential && item.company_visible !== false;
}

function startTime(item) {
  return Date.parse(item.start_date || item.started_at || '') || 0;
}

function period(item) {
  const start = formatDate(item.start_date || item.started_at);
  const end = formatDate(item.end_date || item.ended_at);
  if (item.is_current === true) return [start, 'Actualidad'].filter(Boolean).join(' — ');
  return [start, end].filter(Boolean).join(' — ');
}

function companyName(item) {
  if (item.is_confidential === true || item.company_visible === false) return 'Proyecto confidencial';
  return item.company_name || item.company || item.organization || '';
}

function techNames(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(item => typeof item === 'string' ? item.trim() : item?.name?.trim()).filter(Boolean))];
}

function ExperienceItem({ item, index }) {
  const current = item.is_current === true;
  const company = companyName(item);
  const dates = period(item);
  const technologies = techNames(item.technologies);
  return (
    <li className={`jd-exp-entry${current ? ' is-current' : ''}`}>
      <div className="jd-exp-date">
        <span className="jd-exp-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <span>{dates || 'Periodo no indicado'}</span>
      </div>
      <article className="jd-exp-card">
        <div className="jd-exp-card-head">
          <div>
            {company && <p className="jd-eco-label jd-exp-company">{company}</p>}
            <h3>{item.title || item.position || item.role || 'Experiencia profesional'}</h3>
          </div>
          {current && <span className="jd-exp-current"><span aria-hidden="true"/> Actual</span>}
        </div>
        {isFeatured(item) && (
          <Link className="jd-exp-feature" to="/projects/laminati-crm-a-medida-relbase">
            <span className="jd-eco-label">Proyecto destacado</span>
            <strong>Laminati.cl · E-commerce, CRM a medida e integración con Relbase</strong>
            <span>Ver proyecto <span aria-hidden="true">↗</span></span>
          </Link>
        )}
        {item.description && <p className="jd-exp-description">{item.description}</p>}
        {technologies.length > 0 && (
          <div className="jd-exp-tech">
            <p className="jd-eco-label">Tecnologías utilizadas</p>
            <ul className="jd-eco-tags">{technologies.map(name => <li key={name}>{name}</li>)}</ul>
          </div>
        )}
      </article>
    </li>
  );
}

export default function ExperienceSection() {
  const [state, setState] = useState(initialState);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getPublicExperiences().then(data => {
      const items = data?.experiences || data?.data || data;
      if (!Array.isArray(items)) throw new Error('Formato de experiencias no válido');
      const ordered = items.filter(item => item && item.is_active !== false && item.is_published !== false)
        .sort((a, b) => Number(isFeatured(b)) - Number(isFeatured(a)) || startTime(b) - startTime(a));
      if (active) setState({ status: 'ready', items: ordered });
    }).catch(error => {
      if (!active) return;
      console.error('Error cargando experiencias:', error);
      setState({ status: 'error', items: [] });
    });
    return () => { active = false; };
  }, [attempt]);

  function retry() {
    setState(initialState);
    setAttempt(value => value + 1);
  }

  return (
    <section id="experiencia" className="jd-eco-section jd-exp-section" aria-labelledby="jd-exp-heading">
      <div className="jd-container">
        <div className="jd-eco-index"><span>03 / ENGINEERING JOURNEY</span><span>TRAYECTORIA PROFESIONAL</span></div>
        <div className="jd-exp-layout">
          <header className="jd-exp-intro">
            <p className="jd-eco-label">Experiencia aplicada</p>
            <h2 id="jd-exp-heading" className="jd-eco-heading">Trayectoria <span>profesional.</span></h2>
            <p className="jd-eco-description">Desarrollo de soluciones web, plataformas empresariales e integraciones orientadas a necesidades reales.</p>
            {state.status === 'ready' && state.items.length > 0 && (
              <div className="jd-exp-summary"><strong>{String(state.items.length).padStart(2, '0')}</strong><span>{state.items.length === 1 ? 'Experiencia publicada' : 'Experiencias publicadas'}</span></div>
            )}
            <a href="/#proyectos" className="jd-secondary jd-exp-link">Explorar proyectos <span aria-hidden="true">↗</span></a>
          </header>
          <div className="jd-exp-content" aria-busy={state.status === 'loading'}>
            {state.status === 'loading' && <div role="status" className="jd-eco-skeleton"><span className="sr-only">Cargando experiencia profesional</span>{[1,2,3].map(n => <div key={n} aria-hidden="true"><i/><i/><i/></div>)}</div>}
            {state.status === 'error' && <div className="jd-eco-state" role="alert"><p>No fue posible cargar la experiencia profesional.</p><button type="button" className="jd-secondary" onClick={retry}>Reintentar</button></div>}
            {state.status === 'ready' && (state.items.length ? <ol className="jd-exp-timeline">{state.items.map((item, index) => <ExperienceItem key={item.id || `${item.title}-${index}`} item={item} index={index}/>)}</ol> : <p className="jd-eco-state">Próximamente se publicará la experiencia profesional.</p>)}
          </div>
        </div>
      </div>
    </section>
  );
}
