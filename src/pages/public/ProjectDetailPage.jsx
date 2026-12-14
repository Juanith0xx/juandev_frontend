import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../../components/public/Navbar';
import Footer from '../../components/public/Footer';
import ProjectImageCarousel from '../../components/public/ProjectImageCarousel';
import Seo from '../../components/common/Seo';
import MotionButton from '../../components/ui/MotionButton';
import { buildProjectSchema } from '../../config/site';
import { getPublicProjectBySlug } from '../../services/projectsService';
import '../../styles/project-detail.css';

const TYPE_LABELS = { PERSONAL: 'Personal', PROFESSIONAL: 'Profesional', FREELANCE: 'Freelance', CONFIDENTIAL: 'Confidencial' };
const CATEGORY_LABELS = { FRONTEND: 'Frontend', BACKEND: 'Backend', DATABASE: 'Bases de datos', DEVOPS: 'DevOps', CLOUD: 'Cloud', LANGUAGE: 'Lenguajes', TOOL: 'Herramientas', OTHER: 'Otras tecnologías' };
const clean = value => typeof value === 'string' ? value.trim() : '';
const first = (...values) => values.map(clean).find(Boolean) || '';
const isConfidential = p => p.is_confidential === true || p.project_type === 'CONFIDENTIAL' || p.type === 'CONFIDENTIAL';
const isFeatured = p => p.is_featured === true || p.featured === true;
const shortDescription = p => first(p.short_description, p.description_short, p.summary, p.description);
const longDescription = p => first(p.description, p.long_description, p.full_description, p.short_description, p.summary);
function safeUrl(value, allowRelative = false) {
  const url = clean(value);
  if (allowRelative && /^\/(?!\/)/.test(url) && !url.includes('\\')) return url;
  try { const parsed = new URL(url); return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : ''; } catch { return ''; }
}
function getImages(project) {
  if (isConfidential(project)) return [];
  const result = [];
  const add = (raw, alt) => {
    const url = safeUrl(raw, true);
    if (url && !result.some(item => item.url === url)) result.push({ url, alt: first(alt, project.title) });
  };
  add(first(project.cover_image_url, project.cover_image, project.image_url, project.image), project.title);
  const images = Array.isArray(project.images) ? project.images.filter(Boolean) : [];
  [...images].sort((a,b) => Number(Boolean(b.is_cover || b.is_primary)) - Number(Boolean(a.is_cover || a.is_primary)) || Number(a.display_order ?? a.sort_order ?? 999) - Number(b.display_order ?? b.sort_order ?? 999)).forEach(img => add(first(img.url, img.image_url, img.src), first(img.alt_text, img.alt)));
  return result;
}
function getTechnologies(project) {
  const items = Array.isArray(project.technologies) ? project.technologies : [];
  const seen = new Set();
  return items.flatMap(item => {
    const name = typeof item === 'string' ? clean(item) : first(item?.name, item?.title);
    if (!name || seen.has(name.toLowerCase())) return [];
    seen.add(name.toLowerCase());
    const category = clean(item?.category);
    return [{ name, category: CATEGORY_LABELS[category.toUpperCase()] || category || 'Tecnologías', icon: safeUrl(item?.icon_url, true) }];
  });
}
function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('es-CL', { month:'long', year:'numeric', timeZone:'UTC' }).format(date);
}
function getLinks(project) {
  if (isConfidential(project)) return [];
  return [
    { label:'Visitar proyecto', url:safeUrl(first(project.demo_url, project.live_url, project.project_url, project.website_url)), primary:true },
    { label:'Ver repositorio', url:safeUrl(first(project.github_url, project.repository_url, project.repo_url)), primary:false },
  ].filter(item => item.url);
}

export default function ProjectDetailPage() {
  const { slug } = useParams();
  return <ProjectDetail key={slug} slug={slug} />;
}

function ProjectDetail({ slug }) {
  const [state, setState] = useState({ loading:true, project:null, error:'' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    getPublicProjectBySlug(slug).then(data => {
      const project = data?.project || data?.data || data;
      if (!project?.title || data?.success === false) throw new Error('Proyecto no disponible.');
      if (active) setState({ loading:false, project, error:'' });
    }).catch(error => {
      if (active) setState({ loading:false, project:null, error:error.response?.data?.message || 'No fue posible cargar el proyecto.' });
    });
    return () => { active = false; };
  }, [slug, attempt]);
  const { project, loading, error } = state;
  const confidential = project ? isConfidential(project) : false;
  const images = project ? getImages(project) : [];
  const description = project ? shortDescription(project) || 'Proyecto del portafolio de Juan Estay.' : 'Proyecto del portafolio de Juan Estay, desarrollador Full Stack.';
  return (
    <div className="theme-page min-h-screen jd-detail-page">
      <Seo title={project?.title || (error ? 'Proyecto no disponible' : 'Proyecto')} description={description} canonicalPath={`/projects/${slug}`} image={confidential ? undefined : images[0]?.url} type="article" noIndex={Boolean(error)} structuredData={project ? buildProjectSchema({ project, description, image:images[0]?.url, confidential }) : null} />
      <Navbar />
      <main id="main-content" className="jd-detail-main">
        <div className="jd-detail-container">
          <nav className="jd-detail-breadcrumb" aria-label="Ruta de navegación">
            <Link to="/">Inicio</Link><span aria-hidden="true">/</span><Link to="/projects">Proyectos</Link><span aria-hidden="true">/</span><span aria-current="page">{project?.title || 'Detalle'}</span>
          </nav>
          {loading ? <div className="jd-detail-loading" role="status">Cargando proyecto…<div aria-hidden="true"/><div aria-hidden="true"/></div> : error ? <div className="jd-detail-panel jd-detail-error" role="alert"><h1>Proyecto no disponible</h1><p>{error}</p><div className="jd-detail-actions"><MotionButton label="Reintentar" className="jd-detail-primary" onClick={() => { setState({ loading:true, project:null, error:'' }); setAttempt(n => n+1); }} /><MotionButton label="Volver a proyectos" className="jd-detail-secondary" to="/projects" /></div></div> : project && <ProjectContent project={project} images={images} confidential={confidential} />}
        </div>
      </main>
      <Footer />
    </div>
  );
}
function ProjectContent({ project, images, confidential }) {
  const technologies = getTechnologies(project);
  const links = getLinks(project);
  const groups = technologies.reduce((map, tech) => { if (!map.has(tech.category)) map.set(tech.category, []); map.get(tech.category).push(tech); return map; }, new Map());
  const summary = shortDescription(project);
  const description = longDescription(project);
  const type = confidential ? 'Confidencial' : TYPE_LABELS[project.project_type || project.type] || 'Proyecto';
  const facts = [
    ['Tipo de proyecto', type],
    ...(!confidential && project.client_visible !== false && clean(project.client_name) ? [['Cliente', project.client_name]] : []),
    ...(formatDate(project.start_date) ? [['Inicio', formatDate(project.start_date)]] : []),
    ...(formatDate(project.end_date) ? [['Término', formatDate(project.end_date)]] : []),
    ...(technologies.length ? [['Tecnologías registradas', String(technologies.length).padStart(2,'0')]] : []),
  ];
  return <>
    <div className="jd-detail-index"><span>ENGINEERING CASE STUDY</span><span>01 / PRESENTACIÓN</span></div>
    <section className="jd-detail-hero" aria-labelledby="project-title">
      <div className="jd-detail-intro">
        <div className="jd-detail-labels"><span>{type}</span>{isFeatured(project) && <span>Destacado</span>}</div>
        <h1 id="project-title">{project.title}<span>.</span></h1>
        {summary && <p className="jd-detail-lead">{summary}</p>}
        {links.length > 0 && <div className="jd-detail-actions">{links.map(link => <MotionButton key={link.label} label={link.label} href={link.url} className={link.primary ? 'jd-detail-primary' : 'jd-detail-secondary'} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">↗</span></MotionButton>)}</div>}
      </div>
      <aside className="jd-detail-panel jd-detail-facts" aria-label="Ficha técnica">
        <p className="jd-detail-kicker">PROJECT / BRIEF</p><h2>Ficha técnica</h2>
        <dl>{facts.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </aside>
    </section>
    <nav className="jd-detail-jumps" aria-label="Secciones del proyecto"><a href="#project-overview">Descripción</a>{!confidential && images.length > 0 && <a href="#project-gallery">Galería</a>}{technologies.length > 0 && <a href="#project-stack">Stack tecnológico</a>}<a href="#project-contact">Contacto</a></nav>
    {confidential ? <section id="project-overview" className="jd-detail-panel jd-detail-confidential"><span className="jd-detail-lock" aria-hidden="true">⌑</span><div><p className="jd-detail-kicker">02 / CONFIDENCIALIDAD</p><h2>Información protegida</h2><p>Este proyecto se presenta únicamente de forma general. No se muestran nombres de clientes, capturas, repositorios ni enlaces de la implementación.</p>{summary && <p>{summary}</p>}</div></section> : <>
      {images.length > 0 && <section id="project-gallery" className="jd-detail-section"><div className="jd-detail-section-head"><div><p className="jd-detail-kicker">02 / VISUAL OVERVIEW</p><h2>El proyecto en imágenes.</h2></div><span className="jd-detail-count">{String(images.length).padStart(2,'0')} {images.length===1?'CAPTURA':'CAPTURAS'}</span></div><ProjectImageCarousel key={project.slug || project.title} images={images} projectTitle={project.title} /></section>}
      <section id="project-overview" className="jd-detail-section jd-detail-story"><div><p className="jd-detail-kicker">{images.length ? '03' : '02'} / CONTEXTO</p><h2>Contexto y solución.</h2></div><div className="jd-detail-panel jd-detail-description"><p>{description || 'La descripción detallada de este proyecto aún no está publicada.'}</p></div></section>
    </>}
    {technologies.length > 0 && <section id="project-stack" className="jd-detail-section"><div className="jd-detail-section-head"><div><p className="jd-detail-kicker">TECH STACK / IMPLEMENTACIÓN</p><h2>Tecnologías utilizadas.</h2></div><span className="jd-detail-count">{technologies.length} REGISTRADAS</span></div><div className="jd-detail-tech-grid">{Array.from(groups, ([category, items]) => <article className="jd-detail-panel jd-detail-tech-group" key={category}><h3>{category}</h3><div>{items.map(tech => <span className="jd-detail-tech" key={tech.name}>{tech.icon && <img src={tech.icon} alt="" loading="lazy" width="20" height="20" onError={event => { event.currentTarget.hidden = true; }} />}{tech.name}</span>)}</div></article>)}</div></section>}
    <section id="project-contact" className="jd-detail-contact"><div><p className="jd-detail-kicker">NEXT PROJECT</p><h2>¿Construimos algo juntos?</h2><p>Conversemos sobre tu próximo proyecto y sus requerimientos técnicos.</p></div><div className="jd-detail-actions"><MotionButton label="Hablemos" href="/#contacto" className="jd-detail-primary"><span aria-hidden="true">↗</span></MotionButton><MotionButton label="Todos los proyectos" to="/projects" className="jd-detail-secondary"><span aria-hidden="true">↖</span></MotionButton></div></section>
  </>;
}
