import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicProjects } from "../../services/projectsService";
import "../../styles/showcase.css";

function isFeatured(project) {
  return project.is_featured === true || project.featured === true;
}
function isConfidential(project) {
  return project.is_confidential === true || project.project_type === "CONFIDENTIAL" || project.type === "CONFIDENTIAL";
}
function getTechnologies(project) {
  const items = Array.isArray(project.technologies) ? project.technologies : [];
  return [...new Set(items.map(item => typeof item === "string" ? item.trim() : String(item?.name || "").trim()).filter(Boolean))];
}
function getProjectImage(project) {
  if (isConfidential(project)) return null;
  const images = Array.isArray(project.images) ? project.images : [];
  const primary = images.find(image => image?.is_primary || image?.is_cover);
  return project.cover_image_url || project.cover_image || project.image_url || project.image || primary?.url || primary?.image_url || images[0]?.url || images[0]?.image_url || null;
}
function getDescription(project) {
  return project.short_description || project.description_short || project.summary || project.description || "Proyecto de desarrollo de software.";
}

export default function ProjectsSection() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    getPublicProjects().then(data => {
      const list = data?.projects || data?.data || data;
      if (!Array.isArray(list)) throw new Error("Formato de proyectos no válido");
      if (active) setProjects(list.filter(p => p && p.is_published !== false && p.is_active !== false));
    }).catch(() => {
      if (active) setError("No fue posible cargar los proyectos en este momento.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);
  const technologies = useMemo(() => [...new Set(projects.flatMap(getTechnologies))].sort((a,b) => a.localeCompare(b, "es")), [projects]);
  const ordered = useMemo(() => [...projects].sort((a,b) => Number(isFeatured(b)) - Number(isFeatured(a))), [projects]);
  const matches = filter ? ordered.filter(p => getTechnologies(p).includes(filter)) : ordered;
  const shown = filter ? matches : matches.slice(0, 4);
  return (
    <section id="proyectos" className="jd-showcase jd-work-section" aria-labelledby="jd-work-title">
      <div className="jd-showcase-container">
        <div className="jd-showcase-index"><span>02 / SELECTED WORK</span><span>PORTAFOLIO</span></div>
        <header className="jd-showcase-header">
          <div><h2 id="jd-work-title">Proyectos que resuelven <span>problemas reales.</span></h2><p>Arquitectura, desarrollo e integración de soluciones digitales.</p></div>
          <Link className="jd-showcase-button jd-showcase-outline" to="/projects">Todos los proyectos <span aria-hidden="true">↗</span></Link>
        </header>
        {loading ? <div className="jd-showcase-skeleton" role="status">Cargando proyectos…</div> : error ? <div className="jd-showcase-message" role="alert">{error}<button className="jd-showcase-button jd-showcase-outline" type="button" onClick={() => {setError("");setLoading(true);setAttempt(v=>v+1);}}>Reintentar</button></div> : projects.length === 0 ? <div className="jd-showcase-message">Próximamente se publicarán proyectos.</div> : <>
          <div className="jd-work-toolbar"><div className="jd-work-filters" role="group" aria-label="Filtrar proyectos por tecnología"><button type="button" aria-pressed={!filter} onClick={() => setFilter("")}>Todos</button>{technologies.map(tech => <button key={tech} type="button" aria-pressed={filter === tech} onClick={() => setFilter(tech)}>{tech}</button>)}</div><span className="jd-showcase-counter" role="status">{shown.length} de {matches.length}</span></div>
          {shown.length ? <div className="jd-work-grid">{shown.map((project,index) => <ProjectCard key={project.id ?? project.slug ?? index} project={project} main={index===0} number={index+1}/>)}</div> : <div className="jd-showcase-message">No hay proyectos con esta tecnología.</div>}
          <div className="jd-showcase-end"><Link className="jd-showcase-button jd-showcase-outline" to="/projects">Explorar catálogo completo <span aria-hidden="true">↗</span></Link></div>
        </>}
      </div>
    </section>
  );
}

function ProjectCard({project,main,number}) {
  const image = getProjectImage(project);
  const confidential = isConfidential(project);
  const technologies = getTechnologies(project);
  const title = project.title || "Proyecto";
  return <article className={`jd-work-card${main ? " jd-work-featured" : ""}`}>
    <div className="jd-work-visual"><div className="jd-browser"><div className="jd-browser-bar"><span className="jd-browser-dots" aria-hidden="true"><i/><i/><i/></span><span>{confidential ? "Acceso restringido" : title}</span><span aria-hidden="true">↗</span></div><ProjectImage key={image || title} image={image} title={title} confidential={confidential}/></div></div>
    <div className="jd-work-copy"><div className="jd-work-meta"><span>{String(number).padStart(2,"0")} / {confidential ? "CONFIDENCIAL" : isFeatured(project) ? "DESTACADO" : "PROYECTO"}</span></div><h3>{title}</h3><p>{getDescription(project)}</p>
      {technologies.length > 0 && <div className="jd-work-tech" aria-label="Tecnologías">{technologies.slice(0,6).map(tech => <span key={tech}>{tech}</span>)}{technologies.length>6 && <span>+{technologies.length-6}</span>}</div>}
      {project.slug && <Link className="jd-work-link" to={`/projects/${encodeURIComponent(project.slug)}`} aria-label={`Ver proyecto: ${title}`}>Explorar proyecto <span aria-hidden="true">↗</span></Link>}
    </div>
  </article>;
}
function ProjectImage({image,title,confidential}) {
  const [failed,setFailed] = useState(false);
  return <div className="jd-browser-image">{image && !failed ? <img src={image} alt={`Vista de ${title}`} loading="lazy" decoding="async" onError={() => setFailed(true)}/> : <div className="jd-work-placeholder"><span aria-hidden="true">{confidential ? "[ ··· ]" : "</>"}</span><small>{confidential ? "Proyecto confidencial" : "Vista no disponible"}</small></div>}</div>;
}
