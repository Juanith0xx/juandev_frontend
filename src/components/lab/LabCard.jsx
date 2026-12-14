import { Link } from 'react-router-dom';
import NavIcon from '../public/NavIcon';
export default function LabCard({ module, index }) {
  return <article className={`jd-lab-card${module.href ? ' jd-lab-card-live' : ''}`}>
    <div className="jd-lab-card-top"><span className="jd-lab-symbol"><NavIcon name={module.icon} size={24}/></span><span className="jd-lab-meta">/{String(index + 1).padStart(2, '0')}</span></div>
    <span className="jd-lab-meta">{module.stack}</span><h2>{module.title}</h2><p>{module.description}</p>
    {module.href ? <Link to={module.href} className="jd-secondary jd-lab-card-action">Abrir laboratorio <NavIcon name="arrow" size={16}/></Link> : <span className="jd-lab-card-action jd-lab-muted">Planificado</span>}
  </article>;
}
